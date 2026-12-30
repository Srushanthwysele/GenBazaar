import {
  EliteAccessService,
  isLuxuryProductMetadata,
} from './elite-access.service';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FulfillmentMode,
  InventoryReservationStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
  ShoppingGroupMemberStatus,
  ShoppingGroupStatus,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { DeliveryService } from './delivery.service';
import { CheckoutQuoteDto, CreateCheckoutOrderDto } from './dto/checkout.dto';
import { CheckoutDto } from './dto/checkout.dto';
import { InventoryReservationService } from './inventory-reservation.service';
import { updateParentOrderStatus } from './parent-order-status';
import { PUBLISHED_PRODUCT_FILTER } from './published-product-filter';

const PRODUCT_INCLUDE = {
  business: true,
  images: { orderBy: { sortOrder: 'asc' } },
  inventory: true,
  variants: { include: { inventory: true } },
} satisfies Prisma.ProductInclude;

const ORDER_INCLUDE = {
  customer: { include: { user: true } },
  address: true,
  items: {
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: 'asc' } },
          business: true,
        },
      },
    },
  },
  payments: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.OrderInclude;

type CheckoutProduct = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_INCLUDE;
}>;
type CheckoutLine = {
  product: CheckoutProduct;
  variant: CheckoutProduct['variants'][number] | null;
  inventoryId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};
type CheckoutOrderRecord = Prisma.OrderGetPayload<{
  include: typeof ORDER_INCLUDE;
}>;
type GroupCartCheckoutItem = Prisma.GroupCartItemGetPayload<{
  include: {
    contributions: { include: { member: { select: { userId: true } } } };
  };
}>;
type CheckoutOrderInput = Omit<CreateCheckoutOrderDto, 'items'> & {
  items?: CreateCheckoutOrderDto['items'];
};

@Injectable()
export class CheckoutService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CheckoutService.name);
  private expirationTimer?: NodeJS.Timeout;
  private readonly reservationTtlSeconds: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly deliveryService: DeliveryService,
    private readonly reservations: InventoryReservationService,
    private readonly eliteAccess: EliteAccessService,
  ) {
    this.reservationTtlSeconds = config.get<number>(
      'INVENTORY_RESERVATION_TTL_SECONDS',
      900,
    );
  }

  onModuleInit(): void {
    void this.reservations.expireReservations().catch((error) => {
      this.logger.error(
        'Could not recover expired inventory reservations.',
        error,
      );
    });
    this.expirationTimer = setInterval(() => {
      void this.reservations.expireReservations().catch((error) => {
        this.logger.error('Could not expire inventory reservations.', error);
      });
    }, 60_000);
    this.expirationTimer.unref();
  }

  onModuleDestroy(): void {
    if (this.expirationTimer) {
      clearInterval(this.expirationTimer);
    }
  }

  options(pinCode?: string) {
    const delivery = this.deliveryService.options(pinCode);
    const codEnabled =
      this.config.get<string>('CASH_ON_DELIVERY_ENABLED')?.toLowerCase() ===
      'true';

    return {
      delivery,
      paymentMethods: [
        {
          id: 'UPI',
          label: 'UPI',
          available: false,
          reason: 'A UPI payment provider is not configured.',
        },
        {
          id: 'CARD',
          label: 'Debit or credit card',
          available: false,
          reason: 'A card payment provider is not configured.',
        },
        {
          id: 'NET_BANKING',
          label: 'Net banking',
          available: false,
          reason: 'A net banking payment provider is not configured.',
        },
        {
          id: 'GIFT_CARD',
          label: 'Gift card',
          available: false,
          reason: 'Gift card redemption is not configured for checkout.',
        },
        {
          id: 'CASH_ON_DELIVERY',
          label: 'Cash on delivery',
          available: codEnabled && delivery.serviceable,
          reason: !codEnabled
            ? 'Cash on delivery is not enabled.'
            : !delivery.serviceable
              ? 'Choose a serviceable delivery address first.'
              : '',
        },
      ],
    };
  }

  async quote(userId: string, input: CheckoutQuoteDto) {
    return this.prisma.$transaction((tx) =>
      this.buildQuote(tx, userId, input),
    );
  }

  async quoteGroup(userId: string, groupId: string, addressId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "ShoppingGroup"
        WHERE "id" = ${groupId}::uuid FOR UPDATE
      `;
      const group = await tx.shoppingGroup.findUnique({
        where: { id: groupId },
        select: { ownerId: true, status: true },
      });
      if (!group || group.status !== ShoppingGroupStatus.ACTIVE) {
        throw new NotFoundException('Shopping circle is not available.');
      }
      if (group.ownerId !== userId) {
        throw new UnprocessableEntityException(
          'Only the circle owner can confirm checkout.',
        );
      }
      const membership = await tx.shoppingGroupMember.findFirst({
        where: {
          groupId,
          userId,
          status: ShoppingGroupMemberStatus.ACTIVE,
        },
        select: { id: true },
      });
      if (!membership) {
        throw new NotFoundException('Shopping circle is not available.');
      }
      const groupCartItems = await tx.groupCartItem.findMany({
        where: { groupId },
        include: {
          contributions: {
            where: { member: { status: ShoppingGroupMemberStatus.ACTIVE } },
          },
        },
      });
      const items = groupCartItems
        .map((item) => ({
          productId: item.productId,
          ...(item.variantId ? { variantId: item.variantId } : {}),
          quantity: item.contributions.reduce(
            (total, contribution) => total + contribution.quantity,
            0,
          ),
        }))
        .filter((item) => item.quantity > 0);
      if (!items.length) {
        throw new UnprocessableEntityException(
          'Add products to the circle cart before checkout.',
        );
      }
      const quote = await this.buildQuote(tx, userId, {
        addressId,
        items,
      });
      const tier = await tx.groupDiscountTier.findFirst({
        where: {
          active: true,
          minimumAmount: { lte: quote.summary.subtotal },
        },
        orderBy: { minimumAmount: 'desc' },
      });
      const discount = tier
        ? new Prisma.Decimal(quote.summary.subtotal)
            .mul(tier.discountPercent)
            .div(100)
            .toDecimalPlaces(2)
        : new Prisma.Decimal(0);
      const total = new Prisma.Decimal(quote.summary.total).minus(discount);
      return {
        subtotal: quote.summary.subtotal,
        discount: Number(discount),
        discountPercent: tier ? Number(tier.discountPercent) : 0,
        deliveryFee: quote.summary.deliveryFee,
        total: Number(total.toDecimalPlaces(2)),
        delivery: quote.delivery,
      };
    });
  }

  async createOrder(userId: string, input: CreateCheckoutOrderDto) {
    return this.createOrderInternal(userId, input);
  }

  async createGroupOrder(
    userId: string,
    groupId: string,
    input: CheckoutOrderInput,
  ) {
    return this.createOrderInternal(userId, input, groupId);
  }

  private async createOrderInternal(
    userId: string,
    input: CheckoutOrderInput,
    groupId?: string,
  ) {
    const existing = await this.findByRequestId(userId, input.requestId);
    if (existing) {
      if (groupId) {
        const groupOrder = await this.prisma.groupOrder.findFirst({
          where: { orderId: existing.id, groupId, createdById: userId },
          select: { id: true },
        });
        if (!groupOrder) {
          throw new ConflictException(
            'This checkout request belongs to a different order.',
          );
        }
        return { ...this.toClientOrder(existing), groupOrderId: groupOrder.id };
      }
      return this.toClientOrder(existing);
    }

    if (
      this.config.get<string>('CASH_ON_DELIVERY_ENABLED')?.toLowerCase() !==
      'true'
    ) {
      throw new ServiceUnavailableException(
        'Cash on delivery is not currently available.',
      );
    }
    if (input.paymentMethod !== 'CASH_ON_DELIVERY') {
      throw new UnprocessableEntityException(
        'Choose an available payment method.',
      );
    }

    try {
      const orderId = randomUUID();
      const orderNumber = `DM-${orderId.replaceAll('-', '').slice(0, 12).toUpperCase()}`;
      const created = await this.prisma.$transaction(
        async (tx) => {
          let groupCartItems: GroupCartCheckoutItem[] = [];
          let items = input.items ?? [];
          if (groupId) {
            await tx.$queryRaw<{ id: string }[]>`
              SELECT "id" FROM "ShoppingGroup"
              WHERE "id" = ${groupId}::uuid FOR UPDATE
            `;
            const group = await tx.shoppingGroup.findUnique({
              where: { id: groupId },
              select: { ownerId: true, status: true },
            });
            if (!group || group.status !== ShoppingGroupStatus.ACTIVE) {
              throw new NotFoundException('Shopping circle is not available.');
            }
            if (group.ownerId !== userId) {
              throw new UnprocessableEntityException(
                'Only the circle owner can confirm checkout.',
              );
            }
            const member = await tx.shoppingGroupMember.findFirst({
              where: {
                groupId,
                userId,
                status: ShoppingGroupMemberStatus.ACTIVE,
              },
              select: { id: true },
            });
            if (!member) {
              throw new NotFoundException('Shopping circle is not available.');
            }
            groupCartItems = await tx.groupCartItem.findMany({
              where: { groupId },
              include: {
                contributions: {
                  where: {
                    member: { status: ShoppingGroupMemberStatus.ACTIVE },
                  },
                  include: { member: { select: { userId: true } } },
                },
              },
            });
            items = groupCartItems
              .map((item) => ({
                productId: item.productId,
                ...(item.variantId ? { variantId: item.variantId } : {}),
                quantity: item.contributions.reduce(
                  (total, contribution) => total + contribution.quantity,
                  0,
                ),
              }))
              .filter((item) => item.quantity > 0);
            if (!items.length) {
              throw new UnprocessableEntityException(
                'Add products to the circle cart before checkout.',
              );
            }
          }
          const quote = await this.buildQuote(tx, userId, {
            addressId: input.addressId,
            items,
            couponCode: input.couponCode,
          });
          const discountTier = groupId
            ? await tx.groupDiscountTier.findFirst({
                where: {
                  active: true,
                  minimumAmount: { lte: quote.summary.subtotal },
                },
                orderBy: { minimumAmount: 'desc' },
              })
            : null;
          const discount = discountTier
            ? new Prisma.Decimal(quote.summary.subtotal)
                .mul(discountTier.discountPercent)
                .div(100)
                .toDecimalPlaces(2)
            : new Prisma.Decimal(0);
          const total = new Prisma.Decimal(quote.summary.total).minus(discount);
          for (const line of quote.lines) {
            const reserved = await tx.$executeRaw(
              Prisma.sql`UPDATE "Inventory"
                SET "reserved" = "reserved" + ${line.quantity}
                WHERE "id" = ${line.inventoryId}::uuid
                  AND "quantity" - "reserved" >= ${line.quantity}`,
            );
            if (reserved !== 1) {
              throw new UnprocessableEntityException(
                `${line.product.name} no longer has enough stock. Review your cart and try again.`,
              );
            }
          }

          await tx.order.create({
            data: {
              id: orderId,
              orderNumber,
              checkoutRequestId: input.requestId,
              customerId: quote.customerProfileId,
              addressId: quote.address.id,
              deliveryName: input.recipientName.trim(),
              deliveryPhone: input.recipientPhone,
              status: OrderStatus.PLACED,
              paymentStatus: PaymentStatus.PENDING,
              subtotal: new Prisma.Decimal(quote.summary.subtotal),
              deliveryFee: new Prisma.Decimal(quote.summary.deliveryFee),
              discount,
              total,
            },
          });

          const groupOrder = groupId
            ? await tx.groupOrder.create({
                data: {
                  groupId,
                  orderId,
                  createdById: userId,
                  discount,
                },
              })
            : null;
          const sellerLines = new Map<string, CheckoutLine[]>();
          for (const line of quote.lines) {
            const sellerId = line.product.business.sellerId;
            sellerLines.set(sellerId, [
              ...(sellerLines.get(sellerId) ?? []),
              line,
            ]);
          }

          for (const [sellerId, lines] of sellerLines) {
            const sellerOrder = await tx.sellerOrder.create({
              data: {
                orderId,
                sellerId,
                status: OrderStatus.PLACED,
                fulfillmentMode: FulfillmentMode.SELLER_DELIVERY,
                subtotal: new Prisma.Decimal(
                  lines.reduce((sum, line) => sum + line.lineTotal, 0),
                ),
              },
            });
            if (!groupOrder) {
              await tx.orderItem.createMany({
                data: lines.map((line) => ({
                  orderId,
                  sellerOrderId: sellerOrder.id,
                  productId: line.product.id,
                  variantId: line.variant?.id ?? null,
                  productName: line.product.name,
                  variantName: line.variant?.name ?? null,
                  unitPrice: new Prisma.Decimal(line.unitPrice),
                  quantity: line.quantity,
                  lineTotal: new Prisma.Decimal(line.lineTotal),
                })),
              });
              continue;
            }
            for (const line of lines) {
              const orderItem = await tx.orderItem.create({
                data: {
                  orderId,
                  sellerOrderId: sellerOrder.id,
                  productId: line.product.id,
                  variantId: line.variant?.id ?? null,
                  productName: line.product.name,
                  variantName: line.variant?.name ?? null,
                  unitPrice: new Prisma.Decimal(line.unitPrice),
                  quantity: line.quantity,
                  lineTotal: new Prisma.Decimal(line.lineTotal),
                },
              });
              const groupItem = groupCartItems.find(
                (item) =>
                  item.productId === line.product.id &&
                  item.variantId === (line.variant?.id ?? null),
              );
              if (!groupItem) {
                throw new ConflictException(
                  'The circle cart changed during checkout. Review it and try again.',
                );
              }
              const groupOrderItem = await tx.groupOrderItem.create({
                data: {
                  groupOrderId: groupOrder.id,
                  orderItemId: orderItem.id,
                  productId: line.product.id,
                  productName: line.product.name,
                  variantName: line.variant?.name ?? null,
                  unitPrice: new Prisma.Decimal(line.unitPrice),
                  quantity: line.quantity,
                  lineTotal: new Prisma.Decimal(line.lineTotal),
                },
              });
              await tx.groupOrderContribution.createMany({
                data: groupItem.contributions.map((contribution) => ({
                  groupOrderItemId: groupOrderItem.id,
                  userId: contribution.member.userId,
                  quantity: contribution.quantity,
                })),
              });
            }
          }

          await tx.payment.create({
            data: {
              orderId,
              provider: 'CASH_ON_DELIVERY',
              amount: total,
              status: PaymentStatus.PENDING,
            },
          });

          if (groupOrder) {
            await tx.groupPayment.create({
              data: {
                groupOrderId: groupOrder.id,
                payerId: userId,
                provider: 'CASH_ON_DELIVERY',
                amount: total,
                status: PaymentStatus.PENDING,
              },
            });
            await tx.groupCartItem.deleteMany({ where: { groupId } });
          }

          return {
            order: await tx.order.findUniqueOrThrow({
              where: { id: orderId },
              include: ORDER_INCLUDE,
            }),
            groupOrderId: groupOrder?.id ?? null,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      const order = this.toClientOrder(created.order);
      return created.groupOrderId
        ? { ...order, groupOrderId: created.groupOrderId }
        : order;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const duplicate = await this.findByRequestId(userId, input.requestId);
        if (duplicate) {
          if (groupId) {
            const groupOrder = await this.prisma.groupOrder.findFirst({
              where: { orderId: duplicate.id, groupId, createdById: userId },
              select: { id: true },
            });
            if (!groupOrder) {
              throw new ConflictException(
                'This checkout request belongs to a different order.',
              );
            }
            return {
              ...this.toClientOrder(duplicate),
              groupOrderId: groupOrder.id,
            };
          }
          return this.toClientOrder(duplicate);
        }
        throw new ConflictException(
          'This checkout request could not be completed. Please try again.',
        );
      }
      throw error;
    }
  }

  private async buildQuote(
    tx: Prisma.TransactionClient,
    userId: string,
    input: CheckoutQuoteDto,
  ) {
    if (input.couponCode?.trim()) {
      throw new UnprocessableEntityException(
        'Coupons are not currently configured for account checkout.',
      );
    }

    const customer = await tx.customerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!customer) {
      throw new UnprocessableEntityException(
        'A customer account is required to place an order.',
      );
    }

    const address = await tx.address.findFirst({
      where: { id: input.addressId, userId },
    });
    if (!address) {
      throw new NotFoundException(
        'Choose a saved delivery address belonging to your account.',
      );
    }
    const delivery = this.options(address.postalCode).delivery;
    if (!delivery.serviceable || delivery.fee === null) {
      throw new UnprocessableEntityException(delivery.message);
    }

    const keys = new Set<string>();
    for (const item of input.items) {
      const key = `${item.productId}:${item.variantId ?? ''}`;
      if (keys.has(key)) {
        throw new BadRequestException(
          'Each product variant must appear only once in the checkout request.',
        );
      }
      keys.add(key);
    }

    const products = await tx.product.findMany({
      where: {
        id: { in: input.items.map((item) => item.productId) },
        ...PUBLISHED_PRODUCT_FILTER,
      },
      include: PRODUCT_INCLUDE,
    });
    const canAccessElite = await this.eliteAccess.canAccess(userId, tx);
    const productById = new Map(products.map((product) => [product.id, product]));
    const lines: CheckoutLine[] = input.items.map((item) => {
      const product = productById.get(item.productId);
      if (!product) {
        throw new NotFoundException(
          'A product in your cart is no longer available.',
        );
      }
      if (
        !canAccessElite &&
        isLuxuryProductMetadata(product.sellerMetadata)
      ) {
        throw new ForbiddenException(
          'Active DailyMrt Elite access is required for a product in this order.',
        );
      }
      const variant = item.variantId
        ? product.variants.find((entry) => entry.id === item.variantId) ?? null
        : null;
      if (item.variantId && !variant) {
        throw new UnprocessableEntityException(
          `${product.name} has an invalid or unavailable variant.`,
        );
      }
      if (!item.variantId && product.variants.length > 0) {
        throw new UnprocessableEntityException(
          `Choose an available option for ${product.name}.`,
        );
      }
      const inventory = variant?.inventory ?? product.inventory;
      if (!inventory) {
        throw new UnprocessableEntityException(
          `${product.name} is currently out of stock.`,
        );
      }
      const available = Math.max(0, inventory.quantity - inventory.reserved);
      if (item.quantity > available) {
        throw new UnprocessableEntityException(
          available > 0
            ? `Only ${available} of ${product.name} are available.`
            : `${product.name} is currently out of stock.`,
        );
      }
      const unitPrice = Number(variant?.price ?? product.price);
      return {
        product,
        variant,
        inventoryId: inventory.id,
        quantity: item.quantity,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
      };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const total = subtotal + delivery.fee;

    return {
      customerProfileId: customer.id,
      address,
      lines,
      summary: {
        price: subtotal,
        subtotal,
        discount: 0,
        couponDiscount: 0,
        deliveryDiscount: 0,
        deliveryFee: delivery.fee,
        platformFee: 0,
        handlingFee: 0,
        convenienceFee: 0,
        total,
        savings: 0,
      },
      delivery: {
        fee: delivery.fee,
        estimatedDays: delivery.estimatedDays,
        estimatedDate: new Date(
          Date.now() + delivery.estimatedDays! * 24 * 60 * 60 * 1000,
        ).toISOString(),
      },
    };
  }

  private async findByRequestId(userId: string, requestId: string) {
    return this.prisma.order.findFirst({
      where: {
        checkoutRequestId: requestId,
        customer: { is: { userId } },
      },
      include: ORDER_INCLUDE,
    });
  }

  private toClientOrder(order: CheckoutOrderRecord) {
    const days = this.deliveryService.getEstimatedDays();
    const summary = {
      price: Number(order.subtotal),
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      couponDiscount: 0,
      deliveryDiscount: 0,
      deliveryFee: Number(order.deliveryFee),
      platformFee: 0,
      handlingFee: 0,
      convenienceFee: 0,
      total: Number(order.total),
      savings: Number(order.discount),
    };
    const deliveryDate = new Date(
      order.createdAt.getTime() + days * 24 * 60 * 60 * 1000,
    ).toISOString();
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      placedAt: order.createdAt.toISOString(),
      customerId: order.customer.userId,
      customerName: order.deliveryName ?? order.customer.user.name,
      mobile: order.deliveryPhone ?? order.customer.user.phone ?? '',
      address: [
        order.address.line1,
        order.address.line2,
        order.address.landmark,
      ]
        .filter(Boolean)
        .join(', '),
      deliveryCity: `${order.address.city}, ${order.address.state}`,
      pincode: order.address.postalCode,
      deliveryOption: 'seller',
      deliveryDate,
      paymentMethod: 'Cash on delivery',
      paymentStatus:
        order.payments[0]?.status === PaymentStatus.PENDING
          ? 'Pending - cash on delivery'
          : order.payments[0]?.status ?? order.paymentStatus,
      status: order.status,
      fulfilmentStatus: order.status.toLowerCase(),
      statusHistory: [
        {
          key: 'placed',
          label: 'Order Placed',
          at: order.createdAt.toISOString(),
        },
      ],
      summary,
      items: order.items.map((item) => ({
        id: item.productId,
        variantId: item.variantId,
        variantName: item.variantName,
        name: item.productName,
        seller: item.product.business.name,
        sellerSlug: item.product.business.slug,
        image: item.product.images[0]?.url ?? null,
        price: Number(item.unitPrice),
        originalPrice: Number(item.unitPrice),
        quantity: item.quantity,
      })),
    };
  }

  async getCheckout(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        customer: { is: { userId } },
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        items: {
          select: {
            productId: true,
            productName: true,
            quantity: true,
            unitPrice: true,
          },
        },
        inventoryReservations: {
          select: {
            status: true,
            expiresAt: true,
          },
        },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    const reservation = order.inventoryReservations[0];
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status.toLowerCase(),
      paymentStatus: order.paymentStatus.toLowerCase(),
      placedAt: order.createdAt,
      items: order.items.map((item) => ({
        productId: item.productId,
        name: item.productName,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
      })),
      reservationStatus: reservation?.status.toLowerCase() ?? null,
      reservationExpiresAt: reservation?.expiresAt ?? null,
    };
  }

  async createCheckout(userId: string, input: CheckoutDto) {
    await this.reservations.expireReservations();
    const profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new BadRequestException('A customer account is required.');
    }

    const address = await this.prisma.address.findFirst({
      where: { id: input.addressId, userId },
      select: { id: true },
    });
    if (!address) {
      throw new NotFoundException('Delivery address not found.');
    }

    const requested = new Map<string, number>();
    for (const item of input.items) {
      requested.set(
        item.productId,
        (requested.get(item.productId) ?? 0) + item.quantity,
      );
    }
    const productIds = [...requested.keys()];
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        ...PUBLISHED_PRODUCT_FILTER,
      },
      select: {
        id: true,
        name: true,
        price: true,
        businessId: true,
        business: {
          select: {
            sellerId: true,
          },
        },
      },
    });
    if (products.length !== productIds.length) {
      throw new BadRequestException('One or more products are unavailable.');
    }

    const subtotal = products.reduce(
      (sum, product) =>
        sum + Number(product.price) * (requested.get(product.id) ?? 0),
      0,
    );
    const orderId = randomUUID();
    const paymentId = randomUUID();
    const orderNumber = `GB-${randomUUID().slice(0, 8).toUpperCase()}`;
    const expiresAt = new Date(Date.now() + this.reservationTtlSeconds * 1_000);

    await this.prisma.$transaction(async (tx) => {
      if (input.expectedCartUpdatedAt) {
        const cart = await tx.cart.findUnique({
          where: { customerId: profile.id },
          select: { id: true },
        });
        if (!cart) {
          throw new ConflictException(
            'Your cart changed. Refresh it before checking out.',
          );
        }

        await tx.$queryRaw<{ id: string }[]>`
          SELECT "id" FROM "Cart" WHERE "id" = ${cart.id}::uuid FOR UPDATE
        `;
        const lockedCart = await tx.cart.findUniqueOrThrow({
          where: { id: cart.id },
          select: { id: true, updatedAt: true },
        });
        if (
          new Date(input.expectedCartUpdatedAt).getTime() !==
          lockedCart.updatedAt.getTime()
        ) {
          throw new ConflictException(
            'Your cart changed on another device. Refresh it before checking out.',
          );
        }

        const storedItems = await tx.cartItem.findMany({
          where: {
            cartId: cart.id,
            productId: { in: productIds },
            variantId: null,
          },
          select: { productId: true, quantity: true },
        });
        if (
          storedItems.length !== requested.size ||
          [...requested].some(([productId, quantity]) => {
            const stored = storedItems.find(
              (item) => item.productId === productId,
            );
            return !stored || stored.quantity !== quantity;
          })
        ) {
          throw new ConflictException(
            'Your cart quantities changed. Refresh it before checking out.',
          );
        }

        await tx.cartItem.deleteMany({
          where: {
            cartId: cart.id,
            productId: { in: productIds },
            variantId: null,
          },
        });
        await tx.cart.update({
          where: { id: cart.id },
          data: {
            updatedAt: new Date(
              Math.max(Date.now(), lockedCart.updatedAt.getTime() + 1),
            ),
          },
        });
      }

      await tx.order.create({
        data: {
          id: orderId,
          orderNumber,
          customerId: profile.id,
          addressId: address.id,
          status: OrderStatus.PLACED,
          paymentStatus: PaymentStatus.PENDING,
          subtotal: new Prisma.Decimal(subtotal),
          deliveryFee: new Prisma.Decimal(0),
          discount: new Prisma.Decimal(0),
          total: new Prisma.Decimal(subtotal),
        },
      });

      const sellerIds = [
        ...new Set(products.map((product) => product.business.sellerId)),
      ];
      const sellerOrderIds = new Map<string, string>();
      for (const sellerId of sellerIds) {
        const sellerOrderId = randomUUID();
        sellerOrderIds.set(sellerId, sellerOrderId);
        const sellerSubtotal = products
          .filter((product) => product.business.sellerId === sellerId)
          .reduce(
            (sum, product) =>
              sum + Number(product.price) * (requested.get(product.id) ?? 0),
            0,
          );
        await tx.sellerOrder.create({
          data: {
            id: sellerOrderId,
            orderId,
            sellerId,
            status: OrderStatus.PLACED,
            fulfillmentMode: FulfillmentMode.SELLER_DELIVERY,
            subtotal: new Prisma.Decimal(sellerSubtotal),
          },
        });
      }

      await tx.orderItem.createMany({
        data: products.map((product) => {
          const quantity = requested.get(product.id) ?? 0;
          const unitPrice = Number(product.price);
          return {
            id: randomUUID(),
            orderId,
            sellerOrderId: sellerOrderIds.get(
              product.business.sellerId,
            ) as string,
            productId: product.id,
            productName: product.name,
            unitPrice: new Prisma.Decimal(unitPrice),
            quantity,
            lineTotal: new Prisma.Decimal(unitPrice * quantity),
          };
        }),
      });

      await this.reservations.reserveInTransaction(
        tx,
        orderId,
        [...requested.entries()].map(([productId, quantity]) => ({
          productId,
          quantity,
        })),
        expiresAt,
      );

      await tx.payment.create({
        data: {
          id: paymentId,
          orderId,
          provider: 'pending',
          amount: new Prisma.Decimal(subtotal),
          status: PaymentStatus.PENDING,
        },
      });
    });

    return {
      orderId,
      orderNumber,
      paymentId,
      reservationExpiresAt: expiresAt,
      subtotal,
      total: subtotal,
    };
  }

  async cancelCheckout(
    userId: string,
    orderId: string,
    reason = 'Customer cancelled before payment was verified.',
  ) {
    await this.reservations.expireReservations();
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        customer: { is: { userId } },
      },
      select: { id: true, status: true, paymentStatus: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    if (order.status === OrderStatus.CONFIRMED) {
      throw new BadRequestException(
        'A confirmed order cannot be cancelled by this workflow.',
      );
    }
    if (order.status === OrderStatus.CANCELLED) {
      return { orderId, status: 'cancelled', idempotent: true };
    }
    if (
      order.status !== OrderStatus.PLACED ||
      order.paymentStatus !== PaymentStatus.PENDING
    ) {
      throw new ConflictException(
        'Only an unpaid order with an active reservation can be cancelled here.',
      );
    }

    const cancellationReason = reason.trim();
    if (!cancellationReason) {
      throw new BadRequestException('A cancellation reason is required.');
    }
    let idempotent = false;

    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`
        SELECT "id" FROM "Order" WHERE "id" = ${orderId}::uuid FOR UPDATE
      `);
      const current = await tx.order.findFirst({
        where: {
          id: orderId,
          customer: { is: { userId } },
        },
        select: { status: true, paymentStatus: true },
      });
      if (!current) {
        throw new NotFoundException('Order not found.');
      }
      if (current.status === OrderStatus.CANCELLED) {
        idempotent = true;
        return;
      }
      if (
        current.status !== OrderStatus.PLACED ||
        current.paymentStatus !== PaymentStatus.PENDING
      ) {
        throw new ConflictException(
          'Only an unpaid order with an active reservation can be cancelled here.',
        );
      }
      await this.reservations.releaseInTransaction(
        tx,
        orderId,
        InventoryReservationStatus.RELEASED,
      );
      await tx.order.update({
        where: { id: orderId },
        data: { paymentStatus: PaymentStatus.FAILED },
      });
      await tx.sellerOrder.updateMany({
        where: { orderId },
        data: { status: OrderStatus.CANCELLED },
      });
      await updateParentOrderStatus(tx, orderId);
      await tx.payment.updateMany({
        where: { orderId, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.FAILED },
      });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'Customer cancelled pending checkout',
          record: orderId,
          details: cancellationReason,
        },
      });
    });
    return { orderId, status: 'cancelled', ...(idempotent ? { idempotent } : {}) };
  }
}
