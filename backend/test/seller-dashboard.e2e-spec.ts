import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import {
  BusinessActivationStatus,
  BusinessStatus,
  FulfillmentMode,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  VerificationStatus,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

function assertDisposableDatabase() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl || process.env.NODE_ENV !== 'test') {
    throw new Error(
      'Seller dashboard E2E tests require an explicit disposable test database.',
    );
  }
  const url = new URL(rawUrl);
  const database = decodeURIComponent(url.pathname.replace(/^\//, ''));
  if (
    !['127.0.0.1', 'localhost', '::1'].includes(url.hostname) ||
    database !== 'genbazaar_phase5_test'
  ) {
    throw new Error(
      'Seller dashboard E2E tests are restricted to genbazaar_phase5_test.',
    );
  }
}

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

describe('Seller dashboard APIs (disposable PostgreSQL)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let sellerToken: string;
  let otherSellerToken: string;
  let sellerUserId: string;
  let otherSellerUserId: string;
  let customerUserId: string;
  let categoryId: string;

  beforeAll(async () => {
    assertDisposableDatabase();
    sellerUserId = randomUUID();
    otherSellerUserId = randomUUID();
    customerUserId = randomUUID();

    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    await prisma.role.upsert({
      where: { name: 'SELLER' },
      update: {},
      create: { name: 'SELLER' },
    });
    await prisma.role.upsert({
      where: { name: 'CUSTOMER' },
      update: {},
      create: { name: 'CUSTOMER' },
    });
    const sellerRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'SELLER' },
    });
    const customerRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'CUSTOMER' },
    });

    const category = await prisma.category.create({
      data: {
        name: `Phase5 Synthetic ${randomUUID()}`,
        slug: `phase5-synthetic-${randomUUID()}`,
        active: true,
      },
    });
    categoryId = category.id;

    const seller = await prisma.user.create({
      data: {
        id: sellerUserId,
        name: 'Phase 5 Seller',
        email: `phase5-seller-${randomUUID()}@example.test`,
        passwordHash: 'synthetic-only',
        roles: { create: { roleId: sellerRole.id } },
        sellerProfile: {
          create: {
            verificationStatus: VerificationStatus.APPROVED,
            businesses: {
              create: {
                name: 'Phase 5 Synthetic Shop',
                slug: `phase5-shop-${randomUUID()}`,
                status: BusinessStatus.ACTIVE,
                activationStatus: BusinessActivationStatus.APPROVED,
                categories: { connect: { id: categoryId } },
              },
            },
          },
        },
      },
      include: { sellerProfile: { include: { businesses: true } } },
    });
    const otherSeller = await prisma.user.create({
      data: {
        id: otherSellerUserId,
        name: 'Phase 5 Other Seller',
        email: `phase5-other-${randomUUID()}@example.test`,
        passwordHash: 'synthetic-only',
        roles: { create: { roleId: sellerRole.id } },
        sellerProfile: {
          create: {
            verificationStatus: VerificationStatus.APPROVED,
            businesses: {
              create: {
                name: 'Phase 5 Other Shop',
                slug: `phase5-other-shop-${randomUUID()}`,
                status: BusinessStatus.ACTIVE,
                activationStatus: BusinessActivationStatus.APPROVED,
                categories: { connect: { id: categoryId } },
              },
            },
          },
        },
      },
      include: { sellerProfile: { include: { businesses: true } } },
    });
    const customer = await prisma.user.create({
      data: {
        id: customerUserId,
        name: 'Phase 5 Customer',
        email: `phase5-customer-${randomUUID()}@example.test`,
        passwordHash: 'synthetic-only',
        roles: { create: { roleId: customerRole.id } },
        customerProfile: { create: {} },
        addresses: {
          create: {
            line1: '1 Synthetic Street',
            city: 'Test City',
            state: 'Test State',
            postalCode: '000000',
          },
        },
      },
      include: { customerProfile: true, addresses: true },
    });

    const sellerProfileId = seller.sellerProfile!.id;
    const otherSellerProfileId = otherSeller.sellerProfile!.id;
    const businessId = seller.sellerProfile!.businesses[0].id;
    const otherBusinessId = otherSeller.sellerProfile!.businesses[0].id;

    const product = await prisma.product.create({
      data: {
        businessId,
        categoryId,
        name: 'Phase 5 Synthetic Product',
        slug: `phase5-product-${randomUUID()}`,
        description: 'Synthetic dashboard product',
        price: 500,
        status: ProductStatus.APPROVED,
        inventory: { create: { quantity: 12, reserved: 2 } },
      },
    });
    await prisma.product.create({
      data: {
        businessId: otherBusinessId,
        categoryId,
        name: 'Other Seller Product',
        slug: `phase5-other-product-${randomUUID()}`,
        description: 'Synthetic isolation product',
        price: 250,
        status: ProductStatus.APPROVED,
        inventory: { create: { quantity: 3, reserved: 0 } },
      },
    });

    const addressId = customer.addresses[0].id;
    async function createOrder(options: {
      paymentStatus: PaymentStatus;
      sellerId: string;
      productId: string;
      amount: number;
      orderNumber: string;
    }) {
      const order = await prisma.order.create({
        data: {
          orderNumber: options.orderNumber,
          customerId: customer.customerProfile!.id,
          addressId,
          status: OrderStatus.PLACED,
          paymentStatus: options.paymentStatus,
          subtotal: options.amount,
          deliveryFee: 0,
          total: options.amount,
        },
      });
      const sellerOrder = await prisma.sellerOrder.create({
        data: {
          orderId: order.id,
          sellerId: options.sellerId,
          status: OrderStatus.PLACED,
          fulfillmentMode: FulfillmentMode.LOCALKART_DELIVERY,
          subtotal: options.amount,
          items: {
            create: {
              orderId: order.id,
              productId: options.productId,
              productName: 'Phase 5 Synthetic Product',
              unitPrice: options.amount,
              quantity: 1,
              lineTotal: options.amount,
            },
          },
        },
      });
      await prisma.payment.create({
        data: {
          orderId: order.id,
          provider: 'SYNTHETIC',
          amount: options.amount,
          status: options.paymentStatus,
        },
      });
      return sellerOrder;
    }

    await createOrder({
      paymentStatus: PaymentStatus.PAID,
      sellerId: sellerProfileId,
      productId: product.id,
      amount: 500,
      orderNumber: `GB-P5-${randomUUID().slice(0, 8)}`,
    });
    await createOrder({
      paymentStatus: PaymentStatus.PENDING,
      sellerId: sellerProfileId,
      productId: product.id,
      amount: 300,
      orderNumber: `GB-P5-${randomUUID().slice(0, 8)}`,
    });

    const jwt = app.get(JwtService);
    sellerToken = await jwt.signAsync({
      sub: sellerUserId,
      role: 'seller',
      type: 'access',
    });
    otherSellerToken = await jwt.signAsync({
      sub: otherSellerUserId,
      role: 'seller',
      type: 'access',
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({
        where: {
          customer: { is: { userId: customerUserId } },
        },
      });
      await prisma.user.deleteMany({
        where: {
          id: { in: [sellerUserId, otherSellerUserId, customerUserId] },
        },
      });
      await prisma.category.deleteMany({ where: { id: categoryId } });
    }
    await app?.close();
  });

  it('rejects unauthenticated dashboard requests', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/seller/dashboard/summary')
      .expect(401);
  });

  it('returns seller-scoped paid-only summary and inventory data', async () => {
    const today = indiaToday();
    const response = await request(app.getHttpServer())
      .get('/api/v1/seller/dashboard/summary')
      .set('Authorization', `Bearer ${sellerToken}`)
      .query({ from: '2026-01-01', to: today, granularity: 'monthly' });
    if (response.status !== 200) {
      throw new Error(
        `Dashboard summary returned ${response.status}: ${JSON.stringify(response.body)}`,
      );
    }

    expect(response.body.summary.totalOrders).toBe(2);
    expect(response.body.summary.pendingOrders).toBe(1);
    expect(response.body.summary.verifiedPaidOrders).toBe(1);
    expect(response.body.summary.grossSales).toBe(500);
    expect(response.body.summary.salesAvailable).toBe(true);
    expect(response.body.inventory.quantity).toBe(12);
    expect(response.body.inventory.reserved).toBe(2);
    expect(response.body.inventory.available).toBe(10);
  });

  it('returns only the authenticated seller recent orders', async () => {
    const today = indiaToday();
    const response = await request(app.getHttpServer())
      .get('/api/v1/seller/dashboard/recent-orders')
      .set('Authorization', `Bearer ${sellerToken}`)
      .query({ from: '2026-01-01', to: today, page: 1, limit: 10 });
    if (response.status !== 200) {
      throw new Error(
        `Recent orders returned ${response.status}: ${JSON.stringify(response.body)}`,
      );
    }

    expect(response.body.pagination.total).toBe(2);
    expect(response.body.items).toHaveLength(2);
    expect(JSON.stringify(response.body)).not.toContain('000 Synthetic');
  });

  it('does not expose another seller data', async () => {
    const today = indiaToday();
    const response = await request(app.getHttpServer())
      .get('/api/v1/seller/dashboard/recent-orders')
      .set('Authorization', `Bearer ${otherSellerToken}`)
      .query({ from: '2026-01-01', to: today, page: 1, limit: 10 });
    if (response.status !== 200) {
      throw new Error(
        `Other seller recent orders returned ${response.status}: ${JSON.stringify(response.body)}`,
      );
    }

    expect(response.body.pagination.total).toBe(0);
    expect(response.body.items).toEqual([]);
  });
});
