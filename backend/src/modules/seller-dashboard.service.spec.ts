import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  BusinessActivationStatus,
  BusinessStatus,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { SellerDashboardOrdersQueryDto } from './dto/seller-dashboard-query.dto';
import { SellerDashboardService } from './seller-dashboard.service';

function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const value = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function firstCallArgument(mock: jest.Mock<unknown, unknown[]>): unknown {
  return mock.mock.calls[0]?.[0];
}

function createDashboardService() {
  const mocks = {
    findSellerProfile: jest.fn<Promise<unknown>, unknown[]>(),
    countSellerOrders: jest.fn<Promise<unknown>, unknown[]>(),
    groupSellerOrdersByStatus: jest.fn<Promise<unknown>, unknown[]>(),
    aggregateSellerOrders: jest.fn<Promise<unknown>, unknown[]>(),
    aggregateOrderItems: jest.fn<Promise<unknown>, unknown[]>(),
    countProducts: jest.fn<Promise<unknown>, unknown[]>(),
    findProducts: jest.fn<Promise<unknown>, unknown[]>(),
    findSellerOrders: jest.fn<Promise<unknown>, unknown[]>(),
    rawQuery: jest.fn<Promise<unknown>, unknown[]>(),
  };
  const prisma = {
    sellerProfile: { findUnique: mocks.findSellerProfile },
    sellerOrder: {
      count: mocks.countSellerOrders,
      groupBy: mocks.groupSellerOrdersByStatus,
      aggregate: mocks.aggregateSellerOrders,
      findMany: mocks.findSellerOrders,
    },
    orderItem: { aggregate: mocks.aggregateOrderItems },
    product: { count: mocks.countProducts, findMany: mocks.findProducts },
    $queryRaw: mocks.rawQuery,
  } as unknown as PrismaService;
  return { prisma, service: new SellerDashboardService(prisma), mocks };
}

function mockSeller(mocks: ReturnType<typeof createDashboardService>['mocks']) {
  mocks.findSellerProfile.mockResolvedValue({
    id: 'seller-profile-a',
    verificationStatus: VerificationStatus.APPROVED,
    user: { status: UserStatus.ACTIVE },
    businesses: [
      {
        id: 'business-a',
        name: 'Seller A Shop',
        status: BusinessStatus.ACTIVE,
        activationStatus: BusinessActivationStatus.APPROVED,
      },
    ],
  });
}

function mockSummary(
  mocks: ReturnType<typeof createDashboardService>['mocks'],
) {
  mockSeller(mocks);
  mocks.countSellerOrders
    .mockResolvedValueOnce(5)
    .mockResolvedValueOnce(3)
    .mockResolvedValueOnce(2);
  mocks.groupSellerOrdersByStatus.mockResolvedValue([
    { status: OrderStatus.PLACED, _count: { _all: 2 } },
    { status: OrderStatus.DELIVERED, _count: { _all: 3 } },
  ]);
  mocks.aggregateSellerOrders
    .mockResolvedValueOnce({
      _sum: { subtotal: null },
      _count: { _all: 0 },
    })
    .mockResolvedValueOnce({
      _sum: { subtotal: null },
      _count: { _all: 0 },
    });
  mocks.aggregateOrderItems
    .mockResolvedValueOnce({ _sum: { quantity: null } })
    .mockResolvedValueOnce({ _sum: { quantity: null } });
  mocks.countProducts.mockResolvedValueOnce(4).mockResolvedValueOnce(2);
  mocks.findProducts
    .mockResolvedValueOnce([
      {
        id: 'product-low',
        name: 'Low stock',
        status: ProductStatus.PENDING,
        images: [],
        inventory: { quantity: 8, reserved: 3 },
        variants: [{ inventory: { quantity: 7, reserved: 2 } }],
      },
      {
        id: 'product-fallback',
        name: 'Variant fallback stock',
        status: ProductStatus.PENDING,
        images: [],
        inventory: { quantity: 4, reserved: 1 },
        variants: [{ inventory: null }],
      },
      {
        id: 'product-out',
        name: 'Out of stock',
        status: ProductStatus.APPROVED,
        images: [],
        inventory: { quantity: 2, reserved: 2 },
        variants: [],
      },
    ])
    .mockResolvedValueOnce([]);
  mocks.rawQuery
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([]);
}

describe('SellerDashboardService', () => {
  it('scopes summary queries to the authenticated seller and separates no revenue from zero', async () => {
    const { service, mocks } = createDashboardService();
    mockSummary(mocks);
    const today = indiaToday();

    const result = await service.getSummary('user-a', {
      from: today,
      to: today,
      granularity: 'daily',
    });

    expect(firstCallArgument(mocks.findSellerProfile)).toMatchObject({
      where: { userId: 'user-a' },
    });
    expect(firstCallArgument(mocks.countSellerOrders)).toMatchObject({
      where: { sellerId: 'seller-profile-a' },
    });
    expect(result.summary).toMatchObject({
      totalOrders: 5,
      pendingOrders: 2,
      grossSales: null,
      averageOrderValue: null,
      unitsSold: null,
      salesAvailable: false,
    });
    expect(result.inventory).toMatchObject({
      quantity: 13,
      reserved: 5,
      available: 8,
      lowStock: [
        { productId: 'product-fallback', available: 3 },
        { productId: 'product-low', available: 5 },
      ],
      outOfStock: [{ productId: 'product-out', available: 0 }],
    });
    expect(result.alerts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'pending-products',
          count: 2,
        }),
        expect.objectContaining({
          id: 'pending-payment-orders',
          count: 2,
        }),
      ]),
    );
    expect(firstCallArgument(mocks.aggregateSellerOrders)).toMatchObject({
      where: {
        sellerId: 'seller-profile-a',
        order: {
          is: {
            paymentStatus: PaymentStatus.PAID,
            payments: { some: { status: PaymentStatus.PAID } },
          },
        },
      },
    });
  });

  it('rejects invalid, reversed and future date ranges before running aggregates', async () => {
    const { service, mocks } = createDashboardService();
    mockSeller(mocks);

    await expect(
      service.getSummary('user-a', {
        from: '2026-02-30',
        to: '2026-03-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.getSummary('user-a', {
        from: '2026-03-02',
        to: '2026-03-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.getSummary('user-a', {
        from: '9999-12-30',
        to: '9999-12-31',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(mocks.countSellerOrders).not.toHaveBeenCalled();
  });

  it('rejects requests without a seller profile', async () => {
    const { service, mocks } = createDashboardService();
    mocks.findSellerProfile.mockResolvedValue(null);

    await expect(service.getSummary('not-a-seller', {})).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(mocks.countSellerOrders).not.toHaveBeenCalled();
  });

  it('returns paginated recent orders without exposing delivery addresses', async () => {
    const { service, mocks } = createDashboardService();
    mocks.findSellerProfile.mockResolvedValue({
      id: 'seller-profile-a',
    });
    mocks.countSellerOrders.mockResolvedValue(1);
    mocks.findSellerOrders.mockResolvedValue([
      {
        id: 'seller-order-a',
        status: OrderStatus.PLACED,
        subtotal: 250,
        order: {
          orderNumber: 'GB-100',
          createdAt: new Date('2026-12-27T00:00:00.000Z'),
          status: OrderStatus.PLACED,
          paymentStatus: PaymentStatus.PENDING,
          customer: { user: { name: 'Synthetic Customer' } },
        },
        items: [{ productName: 'Synthetic item', quantity: 2 }],
      },
    ]);
    const query = Object.assign(new SellerDashboardOrdersQueryDto(), {
      from: indiaToday(),
      to: indiaToday(),
      page: 1,
      limit: 5,
      sortBy: 'amount',
      sortOrder: 'asc',
      sellerId: 'seller-profile-b',
    });

    const result = await service.getRecentOrders('user-a', query);

    expect(firstCallArgument(mocks.findSellerOrders)).toMatchObject({
      where: { sellerId: 'seller-profile-a' },
      orderBy: { subtotal: 'asc' },
    });
    expect(result).toMatchObject({
      pagination: { page: 1, limit: 5, total: 1, pages: 1 },
      items: [
        {
          id: 'seller-order-a',
          orderNumber: 'GB-100',
          amount: 250,
          customerName: 'Synthetic Customer',
          products: [{ name: 'Synthetic item', quantity: 2 }],
        },
      ],
    });
    expect(JSON.stringify(result)).not.toContain('deliveryAddress');
  });
});
