import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  InventoryReservationStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { InventoryReservationService } from './inventory-reservation.service';
import { OrdersQueryDto } from './dto/orders-query.dto';

const orderItemInclude = {
  product: {
    select: {
      id: true,
      business: { select: { name: true } },
      images: {
        orderBy: { sortOrder: 'asc' },
        select: { id: true, url: true, altText: true, sortOrder: true },
      },
    },
  },
  variant: { select: { sku: true } },
} satisfies Prisma.OrderItemInclude;

const sellerOrderInclude = {
  order: {
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentStatus: true,
      createdAt: true,
      customer: { select: { user: { select: { name: true } } } },
      address: {
        select: {
          line1: true,
          line2: true,
          landmark: true,
          city: true,
          state: true,
          postalCode: true,
          country: true,
        },
      },
    },
  },
  seller: { select: { user: { select: { name: true } } } },
  items: {
    orderBy: { productName: 'asc' },
    include: orderItemInclude,
  },
} satisfies Prisma.SellerOrderInclude;

const customerOrderInclude = {
  address: {
    select: {
      line1: true,
      line2: true,
      landmark: true,
      city: true,
      state: true,
      postalCode: true,
      country: true,
    },
  },
  sellerOrders: {
    orderBy: { sellerId: 'asc' },
    include: {
      seller: { select: { user: { select: { name: true } } } },
      items: {
        orderBy: { productName: 'asc' },
        include: orderItemInclude,
      },
    },
  },
} satisfies Prisma.OrderInclude;

type SellerOrderRecord = Prisma.SellerOrderGetPayload<{
  include: typeof sellerOrderInclude;
}>;
type CustomerOrderRecord = Prisma.OrderGetPayload<{
  include: typeof customerOrderInclude;
}>;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reservations: InventoryReservationService,
  ) {}

  async listSellerOrders(
    userId: string,
    query = new OrdersQueryDto(),
  ) {
    const sellerId = await this.getSellerId(userId);
    const where = this.sellerOrderFilter(sellerId, query);
    const skip = (query.page - 1) * query.limit;
    const [total, records, statusGroups] = await Promise.all([
      this.prisma.sellerOrder.count({ where }),
      this.prisma.sellerOrder.findMany({
        where,
        include: sellerOrderInclude,
        orderBy: { order: { createdAt: 'desc' } },
        skip,
        take: query.limit,
      }),
      this.prisma.sellerOrder.groupBy({
        by: ['status'],
        where: { sellerId },
        _count: { _all: true },
      }),
    ]);

    return {
      items: records.map((record) => this.toSellerOrder(record)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit),
      },
      statusCounts: Object.fromEntries(
        statusGroups.map(({ status, _count }) => [
          status.toLowerCase(),
          _count._all,
        ]),
      ),
    };
  }

  async getSellerOrder(userId: string, sellerOrderId: string) {
    const sellerId = await this.getSellerId(userId);
    const record = await this.prisma.sellerOrder.findFirst({
      where: { id: sellerOrderId, sellerId },
      include: sellerOrderInclude,
    });
    if (!record) {
      throw new NotFoundException('Order not found.');
    }

    const statusHistory = await this.getAuditEvents([
      record.id,
      record.order.id,
    ]);
    return {
      ...this.toSellerOrder(record),
      statusHistory: statusHistory.map((event) => ({
        action: event.action,
        reason: event.details,
        actor: event.actor.name,
        at: event.createdAt,
      })),
    };
  }

  async rejectSellerOrder(
    userId: string,
    sellerOrderId: string,
    reason: string,
  ) {
    const sellerId = await this.getSellerId(userId);
    const requestedReason = reason.trim();
    if (!requestedReason) {
      throw new ConflictException('A rejection reason is required.');
    }
    const existing = await this.prisma.sellerOrder.findFirst({
      where: { id: sellerOrderId, sellerId },
      select: { id: true, orderId: true },
    });
    if (!existing) {
      throw new NotFoundException('Order not found.');
    }

    await this.reservations.expireReservations();
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`
        SELECT "id" FROM "Order" WHERE "id" = ${existing.orderId}::uuid FOR UPDATE
      `);

      const record = await tx.sellerOrder.findFirst({
        where: { id: sellerOrderId, sellerId },
        include: {
          order: { select: { status: true, paymentStatus: true } },
          items: { select: { productId: true } },
        },
      });
      if (!record) {
        throw new NotFoundException('Order not found.');
      }
      if (record.status === OrderStatus.CANCELLED) {
        return {
          sellerOrderId,
          status: 'cancelled',
          idempotent: true,
        };
      }
      if (
        record.status !== OrderStatus.PLACED ||
        record.order.status !== OrderStatus.PLACED ||
        record.order.paymentStatus !== PaymentStatus.PENDING
      ) {
        throw new ConflictException(
          'Only a pending, unpaid seller order can be rejected.',
        );
      }

      const productIds = [...new Set(record.items.map((item) => item.productId))];
      await this.reservations.releaseProductsInTransaction(
        tx,
        existing.orderId,
        productIds,
      );
      const updated = await tx.sellerOrder.updateMany({
        where: {
          id: sellerOrderId,
          sellerId,
          status: OrderStatus.PLACED,
        },
        data: { status: OrderStatus.CANCELLED },
      });
      if (updated.count !== 1) {
        throw new ConflictException('The seller order changed. Refresh and retry.');
      }
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'Seller order rejected',
          record: sellerOrderId,
          details: requestedReason,
        },
      });

      const remaining = await tx.sellerOrder.findMany({
        where: { orderId: existing.orderId },
        select: { status: true },
      });
      const allCancelled = remaining.every(
        (sellerOrder) => sellerOrder.status === OrderStatus.CANCELLED,
      );
      if (allCancelled) {
        await tx.order.update({
          where: { id: existing.orderId },
          data: {
            status: OrderStatus.CANCELLED,
            paymentStatus: PaymentStatus.FAILED,
          },
        });
        await tx.payment.updateMany({
          where: {
            orderId: existing.orderId,
            status: PaymentStatus.PENDING,
          },
          data: { status: PaymentStatus.FAILED },
        });
      }

      return {
        sellerOrderId,
        status: 'cancelled',
        allSellerOrdersCancelled: allCancelled,
      };
    });
  }

  async listCustomerOrders(
    userId: string,
    query = new OrdersQueryDto(),
  ) {
    const customerId = await this.getCustomerId(userId);
    const where = this.customerOrderFilter(customerId, query);
    const skip = (query.page - 1) * query.limit;
    const [total, records] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        include: customerOrderInclude,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);

    return {
      items: records.map((record) => this.toCustomerOrder(record)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit),
      },
    };
  }

  async getCustomerOrder(userId: string, orderId: string) {
    const customerId = await this.getCustomerId(userId);
    const record = await this.prisma.order.findFirst({
      where: { id: orderId, customerId },
      include: customerOrderInclude,
    });
    if (!record) {
      throw new NotFoundException('Order not found.');
    }

    const records = [
      record.id,
      ...record.sellerOrders.map((sellerOrder) => sellerOrder.id),
    ];
    const events = await this.getAuditEvents(records);
    return {
      ...this.toCustomerOrder(record),
      statusHistory: events
        .filter((event) => event.record === record.id)
        .map((event) => ({
          action: event.action,
          reason: event.details,
          actor: event.actor.name,
          at: event.createdAt,
        })),
      sellerOrders: this.toCustomerOrder(record).sellerOrders.map(
        (sellerOrder) => ({
          ...sellerOrder,
          statusHistory: events
            .filter((event) => event.record === sellerOrder.id)
            .map((event) => ({
              action: event.action,
              reason: event.details,
              actor: event.actor.name,
              at: event.createdAt,
            })),
        }),
      ),
    };
  }

  private async getSellerId(userId: string) {
    const seller = await this.prisma.sellerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!seller) {
      throw new ForbiddenException('A seller account is required.');
    }
    return seller.id;
  }

  private async getCustomerId(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!customer) {
      throw new ForbiddenException('A customer account is required.');
    }
    return customer.id;
  }

  private sellerOrderFilter(
    sellerId: string,
    query: OrdersQueryDto,
  ): Prisma.SellerOrderWhereInput {
    const where: Prisma.SellerOrderWhereInput = { sellerId };
    const clauses: Prisma.SellerOrderWhereInput[] = [];
    if (query.status) {
      clauses.push({ status: query.status });
    }
    const createdAt = this.createdAtFilter(query);
    if (createdAt) {
      clauses.push({ order: { is: { createdAt } } });
    }
    const search = query.q?.trim();
    if (search) {
      clauses.push({
        OR: [
          {
            order: {
              is: {
                orderNumber: { contains: search, mode: 'insensitive' },
              },
            },
          },
          {
            items: {
              some: {
                productName: { contains: search, mode: 'insensitive' },
              },
            },
          },
        ],
      });
    }
    return clauses.length ? { AND: [where, ...clauses] } : where;
  }

  private customerOrderFilter(
    customerId: string,
    query: OrdersQueryDto,
  ): Prisma.OrderWhereInput {
    const where: Prisma.OrderWhereInput = { customerId };
    const clauses: Prisma.OrderWhereInput[] = [];
    if (query.status) {
      clauses.push({ status: query.status });
    }
    const createdAt = this.createdAtFilter(query);
    if (createdAt) {
      clauses.push({ createdAt });
    }
    const search = query.q?.trim();
    if (search) {
      clauses.push({
        OR: [
          { orderNumber: { contains: search, mode: 'insensitive' } },
          {
            sellerOrders: {
              some: {
                items: {
                  some: {
                    productName: { contains: search, mode: 'insensitive' },
                  },
                },
              },
            },
          },
        ],
      });
    }
    return clauses.length ? { AND: [where, ...clauses] } : where;
  }

  private createdAtFilter(query: OrdersQueryDto) {
    if (query.from && query.to && new Date(query.from) > new Date(query.to)) {
      throw new BadRequestException('The start date must be before the end date.');
    }
    const gte = query.from ? new Date(query.from) : undefined;
    const lte = query.to ? new Date(query.to) : undefined;
    if (lte && /^\d{4}-\d{2}-\d{2}$/.test(query.to!)) {
      lte.setUTCHours(23, 59, 59, 999);
    }
    if (!gte && !lte) return undefined;
    return { ...(gte ? { gte } : {}), ...(lte ? { lte } : {}) };
  }

  private toSellerOrder(record: SellerOrderRecord) {
    return {
      id: record.id,
      orderId: record.order.id,
      orderNumber: record.order.orderNumber,
      placedAt: record.order.createdAt,
      status: record.status.toLowerCase(),
      parentStatus: record.order.status.toLowerCase(),
      paymentStatus: record.order.paymentStatus.toLowerCase(),
      fulfillmentMode: record.fulfillmentMode.toLowerCase(),
      subtotal: Number(record.subtotal),
      sellerName: record.seller.user.name,
      customer: {
        name: record.order.customer.user.name,
        deliveryAddress: record.order.address,
      },
      items: record.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        name: item.productName,
        variantName: item.variantName,
        sku: item.variant?.sku ?? null,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        lineTotal: Number(item.lineTotal),
        businessName: item.product.business.name,
        image: item.product.images[0]?.url ?? null,
        images: item.product.images,
      })),
    };
  }

  private toCustomerOrder(record: CustomerOrderRecord) {
    return {
      id: record.id,
      orderNumber: record.orderNumber,
      placedAt: record.createdAt,
      status: record.status.toLowerCase(),
      paymentStatus: record.paymentStatus.toLowerCase(),
      subtotal: Number(record.subtotal),
      deliveryFee: Number(record.deliveryFee),
      discount: Number(record.discount),
      total: Number(record.total),
      address: record.address,
      sellerOrders: record.sellerOrders.map((sellerOrder) => ({
        id: sellerOrder.id,
        sellerName: sellerOrder.seller.user.name,
        status: sellerOrder.status.toLowerCase(),
        fulfillmentMode: sellerOrder.fulfillmentMode.toLowerCase(),
        subtotal: Number(sellerOrder.subtotal),
        items: sellerOrder.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          name: item.productName,
          variantName: item.variantName,
          sku: item.variant?.sku ?? null,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          lineTotal: Number(item.lineTotal),
          sellerName: item.product.business.name,
          image: item.product.images[0]?.url ?? null,
          images: item.product.images,
        })),
      })),
    };
  }

  private async getAuditEvents(records: string[]) {
    return this.prisma.auditLog.findMany({
      where: {
        record: { in: records },
        action: {
          in: [
            'Customer cancelled pending checkout',
            'Seller order rejected',
          ],
        },
      },
      orderBy: { createdAt: 'asc' },
      select: {
        record: true,
        action: true,
        details: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
    });
  }
}
