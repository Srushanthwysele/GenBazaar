import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import {
  BusinessStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  SellerDashboardOrdersQueryDto,
  SellerDashboardQueryDto,
} from './dto/seller-dashboard-query.dto';

const INDIA_TIME_ZONE = 'Asia/Kolkata';
const DAY_MS = 24 * 60 * 60 * 1000;
const LOW_STOCK_THRESHOLD = 10;

type DateRange = {
  from: string;
  to: string;
  fromUtc: Date;
  toExclusiveUtc: Date;
  previousFrom: string;
  previousTo: string;
  previousFromUtc: Date;
  previousToExclusiveUtc: Date;
  days: number;
};

type SalesBucket = {
  period: string;
  orders: number;
  units: number;
  grossSales: number;
};

type OrderBucket = { period: string; orders: number };

type ProductPerformanceRow = {
  id: string;
  name: string;
  category: string;
  status: string;
  image: string | null;
  unitsSold: number;
  orderCount: number;
  grossSales: number;
};

type CategoryPerformanceRow = {
  id: string;
  name: string;
  unitsSold: number;
  orderCount: number;
  productCount: number;
  grossSales: number;
};

function indiaDateString(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: INDIA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function shiftDate(date: string, offset: number) {
  const [year, month, day] = date.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + offset));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
}

function indiaMidnightUtc(date: string) {
  return new Date(`${date}T00:00:00+05:30`);
}

function buildDateRange(
  query: SellerDashboardQueryDto,
  now = new Date(),
): DateRange {
  const today = indiaDateString(now);
  const to = query.to ?? today;
  const from = query.from ?? shiftDate(to, -29);
  const validDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  };

  if (!validDate(from) || !validDate(to)) {
    throw new BadRequestException(
      'Use valid calendar dates in YYYY-MM-DD format.',
    );
  }
  if (from > to) {
    throw new BadRequestException(
      'The start date must be before the end date.',
    );
  }
  if (to > today) {
    throw new BadRequestException('The end date cannot be in the future.');
  }

  const days =
    Math.round(
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
        DAY_MS,
    ) + 1;
  const previousFrom = shiftDate(from, -days);
  const previousTo = shiftDate(from, -1);
  return {
    from,
    to,
    fromUtc: indiaMidnightUtc(from),
    toExclusiveUtc: indiaMidnightUtc(shiftDate(to, 1)),
    previousFrom,
    previousTo,
    previousFromUtc: indiaMidnightUtc(previousFrom),
    previousToExclusiveUtc: indiaMidnightUtc(from),
    days,
  };
}

function percentChange(current: number, previous: number) {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function numeric(value: Prisma.Decimal | number | null | undefined) {
  return value == null ? 0 : Number(value);
}

function paidSellerOrderFilter(
  sellerId: string,
  from: Date,
  toExclusive: Date,
): Prisma.SellerOrderWhereInput {
  return {
    sellerId,
    status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
    order: {
      is: {
        createdAt: { gte: from, lt: toExclusive },
        status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
        paymentStatus: PaymentStatus.PAID,
        payments: { some: { status: PaymentStatus.PAID } },
      },
    },
  };
}

function productInventory(product: {
  inventory: { quantity: number; reserved: number } | null;
  variants: { inventory: { quantity: number; reserved: number } | null }[];
}) {
  const variantRows = product.variants.flatMap((variant) =>
    variant.inventory ? [variant.inventory] : [],
  );
  const usesProductInventory =
    product.variants.length === 0 ||
    product.variants.some((variant) => !variant.inventory);
  const rows = [
    ...(usesProductInventory && product.inventory ? [product.inventory] : []),
    ...variantRows,
  ];
  const quantity = rows.reduce((sum, row) => sum + row.quantity, 0);
  const reserved = rows.reduce((sum, row) => sum + row.reserved, 0);
  return { quantity, reserved, available: Math.max(0, quantity - reserved) };
}

@Injectable()
export class SellerDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string, query: SellerDashboardQueryDto) {
    const seller = await this.prisma.sellerProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        verificationStatus: true,
        user: { select: { status: true } },
        businesses: {
          select: {
            id: true,
            name: true,
            status: true,
            activationStatus: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!seller) {
      throw new ForbiddenException('A seller account is required.');
    }

    const range = buildDateRange(query);
    const currentOrdersWhere: Prisma.SellerOrderWhereInput = {
      sellerId: seller.id,
      order: {
        is: { createdAt: { gte: range.fromUtc, lt: range.toExclusiveUtc } },
      },
    };
    const previousOrdersWhere: Prisma.SellerOrderWhereInput = {
      sellerId: seller.id,
      order: {
        is: {
          createdAt: {
            gte: range.previousFromUtc,
            lt: range.previousToExclusiveUtc,
          },
        },
      },
    };
    const paidCurrentWhere = paidSellerOrderFilter(
      seller.id,
      range.fromUtc,
      range.toExclusiveUtc,
    );
    const paidPreviousWhere = paidSellerOrderFilter(
      seller.id,
      range.previousFromUtc,
      range.previousToExclusiveUtc,
    );
    const granularity =
      query.granularity ??
      (range.days <= 31 ? 'daily' : range.days <= 180 ? 'weekly' : 'monthly');

    const [
      totalOrders,
      previousTotalOrders,
      currentPendingOrders,
      currentPaid,
      previousPaid,
      currentUnits,
      previousUnits,
      statusGroups,
      totalProducts,
      activeProducts,
      products,
      productsWithoutSales,
      paidSales,
      allOrderBuckets,
      topProducts,
      previousTopProducts,
      categories,
    ] = await Promise.all([
      this.prisma.sellerOrder.count({ where: currentOrdersWhere }),
      this.prisma.sellerOrder.count({ where: previousOrdersWhere }),
      this.prisma.sellerOrder.count({
        where: {
          ...currentOrdersWhere,
          status: OrderStatus.PLACED,
          order: {
            is: {
              createdAt: { gte: range.fromUtc, lt: range.toExclusiveUtc },
              paymentStatus: PaymentStatus.PENDING,
            },
          },
        },
      }),
      this.paidOrderAggregate(paidCurrentWhere),
      this.paidOrderAggregate(paidPreviousWhere),
      this.unitsSoldAggregate(paidCurrentWhere),
      this.unitsSoldAggregate(paidPreviousWhere),
      this.prisma.sellerOrder.groupBy({
        by: ['status'],
        where: currentOrdersWhere,
        _count: { _all: true },
      }),
      this.prisma.product.count({
        where: {
          business: { is: { seller: { is: { userId } } } },
        },
      }),
      this.prisma.product.count({
        where: {
          status: ProductStatus.APPROVED,
          business: {
            is: {
              status: BusinessStatus.ACTIVE,
              seller: {
                is: {
                  userId,
                  verificationStatus: VerificationStatus.APPROVED,
                  user: { is: { status: UserStatus.ACTIVE } },
                },
              },
            },
          },
          category: {
            is: {
              active: true,
              OR: [{ parentId: null }, { parent: { is: { active: true } } }],
            },
          },
        },
      }),
      this.prisma.product.findMany({
        where: {
          business: { is: { seller: { is: { userId } } } },
        },
        select: {
          id: true,
          name: true,
          status: true,
          images: {
            orderBy: { sortOrder: 'asc' },
            take: 1,
            select: { url: true },
          },
          inventory: { select: { quantity: true, reserved: true } },
          variants: {
            select: {
              inventory: { select: { quantity: true, reserved: true } },
            },
          },
        },
      }),
      this.prisma.product.findMany({
        where: {
          status: ProductStatus.APPROVED,
          business: { is: { seller: { is: { userId } } } },
          orderItems: {
            none: { sellerOrder: { is: paidCurrentWhere } },
          },
        },
        orderBy: { name: 'asc' },
        take: 6,
        select: {
          id: true,
          name: true,
          status: true,
          images: {
            orderBy: { sortOrder: 'asc' },
            take: 1,
            select: { url: true },
          },
        },
      }),
      this.salesBuckets(seller.id, range, granularity),
      this.orderBuckets(seller.id, range, granularity),
      this.topProducts(seller.id, range),
      this.topProducts(seller.id, {
        ...range,
        from: range.previousFrom,
        to: range.previousTo,
        fromUtc: range.previousFromUtc,
        toExclusiveUtc: range.previousToExclusiveUtc,
      }),
      this.categoryPerformance(seller.id, range),
    ]);

    const stock = products.map((product) => ({
      productId: product.id,
      name: product.name,
      image: product.images[0]?.url ?? null,
      ...productInventory(product),
    }));
    const lowStock = stock
      .filter(
        (item) => item.available > 0 && item.available <= LOW_STOCK_THRESHOLD,
      )
      .sort((left, right) => left.available - right.available);
    const outOfStock = stock.filter((item) => item.available === 0);
    const totalQuantity = stock.reduce((sum, item) => sum + item.quantity, 0);
    const reservedQuantity = stock.reduce(
      (sum, item) => sum + item.reserved,
      0,
    );
    const currentGrossSales = currentPaid.sales;
    const previousGrossSales = previousPaid.sales;
    const currentPaidOrders = currentPaid.orders;
    const previousPaidOrders = previousPaid.orders;
    const currentUnitsSold = currentUnits.units;
    const previousUnitsSold = previousUnits.units;
    const paidSalesByPeriod = new Map(
      paidSales.map((bucket) => [bucket.period, bucket]),
    );
    const previousProductsById = new Map(
      previousTopProducts.map((product) => [product.id, product]),
    );
    const currentProductPerformance = topProducts.map((product) => {
      const previous = previousProductsById.get(product.id);
      return {
        ...product,
        previousUnitsSold: previous?.unitsSold ?? null,
        unitsSoldPercent:
          previous && previous.unitsSold > 0
            ? percentChange(product.unitsSold, previous.unitsSold)
            : null,
        declining:
          Boolean(previous && previous.unitsSold > 0) &&
          product.unitsSold < (previous?.unitsSold ?? 0),
      };
    });
    const sales = allOrderBuckets.map((bucket) => {
      const paidBucket = paidSalesByPeriod.get(bucket.period);
      return {
        ...bucket,
        paidOrders: paidBucket?.orders ?? 0,
        units: paidBucket?.units ?? 0,
        grossSales: paidBucket?.grossSales ?? 0,
      };
    });
    const pendingProducts = products.filter(
      (product) => product.status === ProductStatus.PENDING,
    ).length;

    const business = seller.businesses[0] ?? null;
    const alerts = this.buildAlerts({
      pendingOrders: currentPendingOrders,
      lowStockProducts: lowStock.length,
      outOfStockProducts: outOfStock.length,
      pendingProducts,
      sellerVerificationStatus: seller.verificationStatus,
      businessActivationStatus: business?.activationStatus ?? null,
      businessStatus: business?.status ?? null,
    });

    return {
      timezone: INDIA_TIME_ZONE,
      range: { from: range.from, to: range.to, granularity },
      business: business
        ? {
            name: business.name,
            status: business.status.toLowerCase(),
            activationStatus: business.activationStatus.toLowerCase(),
          }
        : null,
      seller: {
        verificationStatus: seller.verificationStatus.toLowerCase(),
        accountStatus: seller.user.status.toLowerCase(),
      },
      summary: {
        totalOrders,
        pendingOrders: currentPendingOrders,
        verifiedPaidOrders: currentPaidOrders,
        grossSales: currentPaidOrders ? currentGrossSales : null,
        averageOrderValue: currentPaidOrders
          ? currentGrossSales / currentPaidOrders
          : null,
        unitsSold: currentPaidOrders ? currentUnitsSold : null,
        totalProducts,
        activeProducts,
        lowStockProducts: lowStock.length,
        outOfStockProducts: outOfStock.length,
        salesAvailable: currentPaidOrders > 0,
      },
      comparison: {
        totalOrdersPercent: percentChange(totalOrders, previousTotalOrders),
        grossSalesPercent:
          previousPaidOrders > 0 && currentPaidOrders > 0
            ? percentChange(currentGrossSales, previousGrossSales)
            : null,
        unitsSoldPercent:
          previousPaidOrders > 0 && currentPaidOrders > 0
            ? percentChange(currentUnitsSold, previousUnitsSold)
            : null,
      },
      orderStatuses: Object.fromEntries(
        statusGroups.map(({ status, _count }) => [
          status.toLowerCase(),
          _count._all,
        ]),
      ),
      sales,
      topProducts: currentProductPerformance,
      productsWithoutSales:
        currentPaidOrders > 0
          ? productsWithoutSales.map((product) => ({
              id: product.id,
              name: product.name,
              status: product.status.toLowerCase(),
              image: product.images[0]?.url ?? null,
            }))
          : [],
      categories: categories.map((category) => ({
        ...category,
        contributionPercent:
          currentGrossSales > 0
            ? Math.round((category.grossSales / currentGrossSales) * 1000) / 10
            : 0,
      })),
      inventory: {
        quantity: totalQuantity,
        reserved: reservedQuantity,
        available: Math.max(0, totalQuantity - reservedQuantity),
        lowStock,
        outOfStock,
      },
      alerts,
      revenueNote:
        'Gross sales include seller item subtotals from orders with both order and payment status verified as paid. Values are grouped by order date. Seller-specific refunds and net sales are unavailable because refund allocation is not stored.',
    };
  }

  async getRecentOrders(userId: string, query: SellerDashboardOrdersQueryDto) {
    const seller = await this.prisma.sellerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!seller) {
      throw new ForbiddenException('A seller account is required.');
    }

    const range = buildDateRange(query);
    if (query.from && query.to && query.from > query.to) {
      throw new BadRequestException(
        'The start date must be before the end date.',
      );
    }
    const where: Prisma.SellerOrderWhereInput = {
      sellerId: seller.id,
      ...(query.status ? { status: query.status } : {}),
      order: {
        is: {
          createdAt: { gte: range.fromUtc, lt: range.toExclusiveUtc },
        },
      },
      ...(query.q?.trim()
        ? {
            OR: [
              {
                order: {
                  is: {
                    orderNumber: {
                      contains: query.q.trim(),
                      mode: 'insensitive',
                    },
                  },
                },
              },
              {
                items: {
                  some: {
                    productName: {
                      contains: query.q.trim(),
                      mode: 'insensitive',
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };
    const [total, records] = await Promise.all([
      this.prisma.sellerOrder.count({ where }),
      this.prisma.sellerOrder.findMany({
        where,
        select: {
          id: true,
          status: true,
          subtotal: true,
          order: {
            select: {
              orderNumber: true,
              createdAt: true,
              status: true,
              paymentStatus: true,
              customer: {
                select: { user: { select: { name: true } } },
              },
            },
          },
          items: {
            orderBy: { productName: 'asc' },
            select: {
              productName: true,
              quantity: true,
            },
          },
        },
        orderBy:
          query.sortBy === 'amount'
            ? { subtotal: query.sortOrder }
            : { order: { createdAt: query.sortOrder } },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return {
      items: records.map((record) => ({
        id: record.id,
        orderNumber: record.order.orderNumber,
        placedAt: record.order.createdAt,
        status: record.status.toLowerCase(),
        parentStatus: record.order.status.toLowerCase(),
        paymentStatus: record.order.paymentStatus.toLowerCase(),
        amount: Number(record.subtotal),
        customerName: record.order.customer.user.name,
        products: record.items.map((item) => ({
          name: item.productName,
          quantity: item.quantity,
        })),
      })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit),
      },
    };
  }

  private paidOrderAggregate(where: Prisma.SellerOrderWhereInput) {
    return this.prisma.sellerOrder
      .aggregate({
        where,
        _sum: { subtotal: true },
        _count: { _all: true },
      })
      .then((result) => ({
        sales: numeric(result._sum.subtotal),
        orders: result._count._all,
      }));
  }

  private unitsSoldAggregate(where: Prisma.SellerOrderWhereInput) {
    return this.prisma.orderItem
      .aggregate({
        where: { sellerOrder: { is: where } },
        _sum: { quantity: true },
      })
      .then((result) => ({ units: result._sum.quantity ?? 0 }));
  }

  private async salesBuckets(
    sellerId: string,
    range: DateRange,
    granularity: 'daily' | 'weekly' | 'monthly',
  ) {
    const periodExpression =
      granularity === 'daily'
        ? Prisma.sql`date_trunc('day', o."createdAt" AT TIME ZONE ${INDIA_TIME_ZONE})`
        : granularity === 'weekly'
          ? Prisma.sql`date_trunc('week', o."createdAt" AT TIME ZONE ${INDIA_TIME_ZONE})`
          : Prisma.sql`date_trunc('month', o."createdAt" AT TIME ZONE ${INDIA_TIME_ZONE})`;
    return this.prisma.$queryRaw<SalesBucket[]>(Prisma.sql`
      SELECT
        to_char(${periodExpression}, 'YYYY-MM-DD') AS period,
        COUNT(DISTINCT so.id)::int AS orders,
        COALESCE(SUM(item.quantity), 0)::int AS units,
        COALESCE(SUM(item."lineTotal"), 0)::float8 AS "grossSales"
      FROM "SellerOrder" so
      INNER JOIN "Order" o ON o.id = so."orderId"
      INNER JOIN "OrderItem" item ON item."sellerOrderId" = so.id
      WHERE so."sellerId" = ${sellerId}::uuid
        AND so.status NOT IN ('CANCELLED'::"OrderStatus", 'REFUNDED'::"OrderStatus")
        AND o.status NOT IN ('CANCELLED'::"OrderStatus", 'REFUNDED'::"OrderStatus")
        AND o."paymentStatus" = 'PAID'::"PaymentStatus"
        AND o."createdAt" >= ${range.fromUtc}
        AND o."createdAt" < ${range.toExclusiveUtc}
        AND EXISTS (
          SELECT 1 FROM "Payment" payment
          WHERE payment."orderId" = o.id
            AND payment.status = 'PAID'::"PaymentStatus"
        )
      GROUP BY 1
      ORDER BY 1
    `);
  }

  private async orderBuckets(
    sellerId: string,
    range: DateRange,
    granularity: 'daily' | 'weekly' | 'monthly',
  ) {
    const periodExpression =
      granularity === 'daily'
        ? Prisma.sql`date_trunc('day', o."createdAt" AT TIME ZONE ${INDIA_TIME_ZONE})`
        : granularity === 'weekly'
          ? Prisma.sql`date_trunc('week', o."createdAt" AT TIME ZONE ${INDIA_TIME_ZONE})`
          : Prisma.sql`date_trunc('month', o."createdAt" AT TIME ZONE ${INDIA_TIME_ZONE})`;
    return this.prisma.$queryRaw<OrderBucket[]>(Prisma.sql`
      SELECT
        to_char(${periodExpression}, 'YYYY-MM-DD') AS period,
        COUNT(*)::int AS orders
      FROM "SellerOrder" so
      INNER JOIN "Order" o ON o.id = so."orderId"
      WHERE so."sellerId" = ${sellerId}::uuid
        AND o."createdAt" >= ${range.fromUtc}
        AND o."createdAt" < ${range.toExclusiveUtc}
      GROUP BY 1
      ORDER BY 1
    `);
  }

  private async topProducts(
    sellerId: string,
    range: DateRange,
  ): Promise<ProductPerformanceRow[]> {
    return this.prisma.$queryRaw<ProductPerformanceRow[]>(Prisma.sql`
      SELECT
        product.id,
        product.name,
        COALESCE(parent_category.name, category.name) AS category,
        product.status::text AS status,
        (
          SELECT image.url FROM "ProductImage" image
          WHERE image."productId" = product.id
          ORDER BY image."sortOrder", image.id
          LIMIT 1
        ) AS image,
        COALESCE(SUM(item.quantity), 0)::int AS "unitsSold",
        COUNT(DISTINCT seller_order.id)::int AS "orderCount",
        COALESCE(SUM(item."lineTotal"), 0)::float8 AS "grossSales"
      FROM "OrderItem" item
      INNER JOIN "SellerOrder" seller_order ON seller_order.id = item."sellerOrderId"
      INNER JOIN "Order" order_record ON order_record.id = seller_order."orderId"
      INNER JOIN "Product" product ON product.id = item."productId"
      INNER JOIN "Business" business ON business.id = product."businessId"
      INNER JOIN "Category" category ON category.id = product."categoryId"
      LEFT JOIN "Category" parent_category ON parent_category.id = category."parentId"
      WHERE seller_order."sellerId" = ${sellerId}::uuid
        AND business."sellerId" = ${sellerId}::uuid
        AND seller_order.status NOT IN ('CANCELLED'::"OrderStatus", 'REFUNDED'::"OrderStatus")
        AND order_record.status NOT IN ('CANCELLED'::"OrderStatus", 'REFUNDED'::"OrderStatus")
        AND order_record."paymentStatus" = 'PAID'::"PaymentStatus"
        AND order_record."createdAt" >= ${range.fromUtc}
        AND order_record."createdAt" < ${range.toExclusiveUtc}
        AND EXISTS (
          SELECT 1 FROM "Payment" payment
          WHERE payment."orderId" = order_record.id
            AND payment.status = 'PAID'::"PaymentStatus"
        )
      GROUP BY product.id, product.name, product.status, category.name, parent_category.name
      ORDER BY "unitsSold" DESC, "grossSales" DESC, product.name ASC
      LIMIT 8
    `);
  }

  private async categoryPerformance(
    sellerId: string,
    range: DateRange,
  ): Promise<CategoryPerformanceRow[]> {
    return this.prisma.$queryRaw<CategoryPerformanceRow[]>(Prisma.sql`
      SELECT
        COALESCE(parent_category.id, category.id) AS id,
        COALESCE(parent_category.name, category.name) AS name,
        COALESCE(SUM(item.quantity), 0)::int AS "unitsSold",
        COUNT(DISTINCT seller_order.id)::int AS "orderCount",
        COUNT(DISTINCT product.id)::int AS "productCount",
        COALESCE(SUM(item."lineTotal"), 0)::float8 AS "grossSales"
      FROM "OrderItem" item
      INNER JOIN "SellerOrder" seller_order ON seller_order.id = item."sellerOrderId"
      INNER JOIN "Order" order_record ON order_record.id = seller_order."orderId"
      INNER JOIN "Product" product ON product.id = item."productId"
      INNER JOIN "Business" business ON business.id = product."businessId"
      INNER JOIN "Category" category ON category.id = product."categoryId"
      LEFT JOIN "Category" parent_category ON parent_category.id = category."parentId"
      WHERE seller_order."sellerId" = ${sellerId}::uuid
        AND business."sellerId" = ${sellerId}::uuid
        AND seller_order.status NOT IN ('CANCELLED'::"OrderStatus", 'REFUNDED'::"OrderStatus")
        AND order_record.status NOT IN ('CANCELLED'::"OrderStatus", 'REFUNDED'::"OrderStatus")
        AND order_record."paymentStatus" = 'PAID'::"PaymentStatus"
        AND order_record."createdAt" >= ${range.fromUtc}
        AND order_record."createdAt" < ${range.toExclusiveUtc}
        AND EXISTS (
          SELECT 1 FROM "Payment" payment
          WHERE payment."orderId" = order_record.id
            AND payment.status = 'PAID'::"PaymentStatus"
        )
      GROUP BY COALESCE(parent_category.id, category.id), COALESCE(parent_category.name, category.name)
      ORDER BY "grossSales" DESC, "unitsSold" DESC, name ASC
    `);
  }

  private buildAlerts(input: {
    pendingOrders: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    pendingProducts: number;
    sellerVerificationStatus: VerificationStatus;
    businessActivationStatus: string | null;
    businessStatus: BusinessStatus | null;
  }) {
    const alerts: {
      id: string;
      severity: 'warning' | 'info';
      count: number;
      title: string;
      description: string;
      href: string;
    }[] = [];
    if (input.pendingOrders) {
      alerts.push({
        id: 'pending-payment-orders',
        severity: 'info',
        count: input.pendingOrders,
        title: 'Orders awaiting payment',
        description: 'These orders are unpaid and cannot be fulfilled yet.',
        href: '/seller/orders',
      });
    }
    if (input.outOfStockProducts) {
      alerts.push({
        id: 'out-of-stock',
        severity: 'warning',
        count: input.outOfStockProducts,
        title: 'Out-of-stock products',
        description: 'Review product availability and update stock.',
        href: '/seller/inventory',
      });
    }
    if (input.lowStockProducts) {
      alerts.push({
        id: 'low-stock',
        severity: 'warning',
        count: input.lowStockProducts,
        title: 'Low-stock products',
        description: `Available quantity is ${LOW_STOCK_THRESHOLD} units or fewer.`,
        href: '/seller/inventory',
      });
    }
    if (input.pendingProducts) {
      alerts.push({
        id: 'pending-products',
        severity: 'info',
        count: input.pendingProducts,
        title: 'Products pending approval',
        description: 'Check your product listings for review updates.',
        href: '/seller/products',
      });
    }
    if (input.sellerVerificationStatus !== VerificationStatus.APPROVED) {
      alerts.push({
        id: 'seller-verification',
        severity: 'warning',
        count: 1,
        title: 'Seller verification needs attention',
        description: `Verification is ${input.sellerVerificationStatus.toLowerCase()}.`,
        href: '/seller/verification',
      });
    }
    if (
      input.businessActivationStatus &&
      input.businessActivationStatus !== 'APPROVED' &&
      input.businessStatus !== BusinessStatus.ACTIVE
    ) {
      alerts.push({
        id: 'business-activation',
        severity: 'warning',
        count: 1,
        title: 'Business activation is not approved',
        description: `Business status is ${input.businessStatus?.toLowerCase() ?? 'draft'}.`,
        href: '/seller/profile',
      });
    }
    return alerts;
  }
}
