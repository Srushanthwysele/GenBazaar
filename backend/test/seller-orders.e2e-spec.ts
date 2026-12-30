import { EliteAccessService } from '../src/modules/elite-access.service';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import {
  BusinessStatus,
  InventoryReservationStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
  PrismaClient,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/database/prisma.service';
import { CheckoutService } from '../src/modules/checkout.service';
import { DeliveryService } from '../src/modules/delivery.service';
import { InventoryReservationService } from '../src/modules/inventory-reservation.service';
import { OrdersController } from '../src/modules/orders.controller';
import { OrdersService } from '../src/modules/orders.service';
import { SellerOrdersController } from '../src/modules/seller-orders.controller';
import { JwtAuthGuard } from '../src/modules/auth/jwt-auth.guard';
import { JwtStrategy } from '../src/modules/auth/jwt.strategy';

const databaseUrl = process.env.ORDERS_TEST_DATABASE_URL;
const describeWithDisposablePostgres = databaseUrl ? describe : describe.skip;

type SellerFixture = {
  userId: string;
  sellerId: string;
  productId: string;
  token: string;
};

describeWithDisposablePostgres(
  'seller and customer order APIs (disposable PostgreSQL)',
  () => {
    let app: INestApplication<App>;
    let prisma: PrismaClient;
    let jwt: JwtService;
    let checkout: CheckoutService;
    let customerRoleId: string;
    let sellerRoleId: string;
    const jwtSecret = `synthetic-orders-${randomUUID()}-${randomUUID()}`;

    beforeAll(async () => {
      if (!databaseUrl || process.env.NODE_ENV !== 'test') {
        throw new Error(
          'Orders E2E tests require an explicit disposable test database.',
        );
      }
      const testUrl = new URL(databaseUrl);
      const runtimeUrl = new URL(process.env.DATABASE_URL || '');
      const database = decodeURIComponent(testUrl.pathname.replace(/^\//, ''));
      if (
        !['localhost', '127.0.0.1', '::1'].includes(testUrl.hostname) ||
        testUrl.hostname !== runtimeUrl.hostname ||
        testUrl.port !== runtimeUrl.port ||
        database !== 'genbazaar_phase4_orders_20261227' ||
        database !== decodeURIComponent(runtimeUrl.pathname.replace(/^\//, ''))
      ) {
        throw new Error(
          'Orders E2E tests are restricted to the dedicated local Phase 4 database.',
        );
      }

      prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: databaseUrl }),
      });
      await prisma.$connect();

      const customerRole = await prisma.role.upsert({
        where: { name: 'CUSTOMER' },
        update: {},
        create: { name: 'CUSTOMER' },
      });
      const sellerRole = await prisma.role.upsert({
        where: { name: 'SELLER' },
        update: {},
        create: { name: 'SELLER' },
      });
      customerRoleId = customerRole.id;
      sellerRoleId = sellerRole.id;

      const config = new ConfigService({ JWT_ACCESS_SECRET: jwtSecret });
      const reservations = new InventoryReservationService(
        prisma as unknown as PrismaService,
      );
      checkout = new CheckoutService(
        prisma as unknown as PrismaService,
        config,
        new DeliveryService(config),
        reservations,
        new EliteAccessService(prisma as unknown as PrismaService),
      );
      const orders = new OrdersService(
        prisma as unknown as PrismaService,
        reservations,
      );

      const module: TestingModule = await Test.createTestingModule({
        imports: [
          PassportModule.register({ defaultStrategy: 'jwt' }),
          JwtModule.register({
            secret: jwtSecret,
            signOptions: { algorithm: 'HS256', expiresIn: '15m' },
          }),
        ],
        controllers: [OrdersController, SellerOrdersController],
        providers: [
          { provide: ConfigService, useValue: config },
          { provide: PrismaService, useValue: prisma },
          { provide: CheckoutService, useValue: checkout },
          { provide: OrdersService, useValue: orders },
          JwtAuthGuard,
          JwtStrategy,
        ],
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
      jwt = app.get(JwtService);
    });

    afterAll(async () => {
      await app?.close();
      await prisma?.$disconnect();
    });

    async function createCustomer() {
      const suffix = randomUUID();
      const user = await prisma.user.create({
        data: {
          name: 'Synthetic Order Customer',
          email: `orders-customer-${suffix}@example.test`,
          passwordHash: 'synthetic-only',
          status: UserStatus.ACTIVE,
          roles: { create: { roleId: customerRoleId } },
          customerProfile: { create: {} },
          addresses: {
            create: {
              line1: '1 Synthetic Street',
              city: 'Test City',
              state: 'Test State',
              postalCode: '00000',
            },
          },
        },
        include: { addresses: true },
      });
      return {
        user,
        token: await jwt.signAsync({
          sub: user.id,
          role: 'customer',
          type: 'access',
        }),
      };
    }

    async function createSeller(index: number, suffix: string, categoryId: string) {
      const user = await prisma.user.create({
        data: {
          name: `Synthetic Seller ${index}`,
          email: `orders-seller-${index}-${suffix}@example.test`,
          passwordHash: 'synthetic-only',
          status: UserStatus.ACTIVE,
          roles: { create: { roleId: sellerRoleId } },
        },
      });
      const profile = await prisma.sellerProfile.create({
        data: {
          userId: user.id,
          verificationStatus: VerificationStatus.APPROVED,
        },
      });
      const business = await prisma.business.create({
        data: {
          sellerId: profile.id,
          name: `Synthetic Business ${index} ${suffix}`,
          slug: `orders-business-${index}-${suffix}`,
          status: BusinessStatus.ACTIVE,
        },
      });
      const product = await prisma.product.create({
        data: {
          businessId: business.id,
          categoryId,
          name: `Synthetic Product ${index}`,
          slug: `orders-product-${index}-${suffix}`,
          price: new Prisma.Decimal(10),
          status: ProductStatus.APPROVED,
          inventory: { create: { quantity: 10 } },
        },
      });
      return {
        userId: user.id,
        sellerId: profile.id,
        productId: product.id,
        token: await jwt.signAsync({
          sub: user.id,
          role: 'seller',
          type: 'access',
        }),
      } satisfies SellerFixture;
    }

    async function createFixture() {
      const suffix = randomUUID();
      const customer = await createCustomer();
      const category = await prisma.category.create({
        data: {
          name: `Synthetic order category ${suffix}`,
          slug: `orders-category-${suffix}`,
          active: true,
        },
      });
      const sellers = await Promise.all([
        createSeller(0, suffix, category.id),
        createSeller(1, suffix, category.id),
      ]);
      const order = await checkout.createCheckout(customer.user.id, {
        addressId: customer.user.addresses[0].id,
        items: sellers.map((seller) => ({
          productId: seller.productId,
          quantity: 2,
        })),
      });
      const sellerOrders = await prisma.sellerOrder.findMany({
        where: { orderId: order.orderId },
        select: { id: true, sellerId: true },
      });

      return {
        customer,
        sellers,
        orderId: order.orderId,
        sellerOrders,
      };
    }

    it('rejects unauthenticated and wrong-role access to both order APIs', async () => {
      const fixture = await createFixture();

      await request(app.getHttpServer())
        .get('/api/v1/seller/orders')
        .expect(401);
      await request(app.getHttpServer())
        .get('/api/v1/customers/me/orders')
        .expect(401);
      await request(app.getHttpServer())
        .get('/api/v1/seller/orders')
        .set('Authorization', `Bearer ${fixture.customer.token}`)
        .expect(403);
      await request(app.getHttpServer())
        .get('/api/v1/customers/me/orders')
        .set('Authorization', `Bearer ${fixture.sellers[0].token}`)
        .expect(403);
      await request(app.getHttpServer())
        .post(`/api/v1/customers/me/orders/${fixture.orderId}/cancel`)
        .set('Authorization', `Bearer ${fixture.sellers[0].token}`)
        .send({ reason: 'Wrong role request' })
        .expect(403);
    });

    it('isolates each seller and customer to their own orders and items', async () => {
      const fixture = await createFixture();

      for (const seller of fixture.sellers) {
        const response = await request(app.getHttpServer())
          .get('/api/v1/seller/orders')
          .set('Authorization', `Bearer ${seller.token}`)
          .expect(200);
        expect(response.body.items).toHaveLength(1);
        expect(response.body.items[0].items).toHaveLength(1);
        expect(response.body.items[0].items[0].productId).toBe(seller.productId);
        expect(response.body.items[0].paymentStatus).toBe('pending');
      }

      const customerList = await request(app.getHttpServer())
        .get('/api/v1/customers/me/orders')
        .set('Authorization', `Bearer ${fixture.customer.token}`)
        .expect(200);
      expect(customerList.body.items).toHaveLength(1);
      expect(customerList.body.items[0].sellerOrders).toHaveLength(2);

      const detail = await request(app.getHttpServer())
        .get(`/api/v1/customers/me/orders/${fixture.orderId}`)
        .set('Authorization', `Bearer ${fixture.customer.token}`)
        .expect(200);
      expect(detail.body.sellerOrders).toHaveLength(2);

      const otherSellerOrder = fixture.sellerOrders.find(
        (sellerOrder) => sellerOrder.sellerId === fixture.sellers[1].sellerId,
      );
      expect(otherSellerOrder).toBeDefined();
      await request(app.getHttpServer())
        .get(`/api/v1/seller/orders/${otherSellerOrder!.id}`)
        .set('Authorization', `Bearer ${fixture.sellers[0].token}`)
        .expect(404);
      await request(app.getHttpServer())
        .post(`/api/v1/seller/orders/${otherSellerOrder!.id}/reject`)
        .set('Authorization', `Bearer ${fixture.sellers[0].token}`)
        .send({ reason: 'Cross-seller access attempt' })
        .expect(404);

      const otherCustomer = await createCustomer();
      const otherCustomerList = await request(app.getHttpServer())
        .get('/api/v1/customers/me/orders')
        .set('Authorization', `Bearer ${otherCustomer.token}`)
        .expect(200);
      expect(otherCustomerList.body.items).toHaveLength(0);
      await request(app.getHttpServer())
        .get(`/api/v1/customers/me/orders/${fixture.orderId}`)
        .set('Authorization', `Bearer ${otherCustomer.token}`)
        .expect(404);
    });

    it('keeps payment pending without exposing seller fulfillment transitions', async () => {
      const fixture = await createFixture();
      const order = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        include: { payments: true, sellerOrders: true },
      });
      expect(order.paymentStatus).toBe(PaymentStatus.PENDING);
      expect(
        order.payments.every((payment) => payment.status === PaymentStatus.PENDING),
      ).toBe(true);
      expect(
        order.sellerOrders.every(
          (sellerOrder) => sellerOrder.status === OrderStatus.PLACED,
        ),
      ).toBe(true);

      await request(app.getHttpServer())
        .post(`/api/v1/seller/orders/${fixture.sellerOrders[0].id}/accept`)
        .set('Authorization', `Bearer ${fixture.sellers[0].token}`)
        .expect(404);
      await request(app.getHttpServer())
        .patch(`/api/v1/seller/orders/${fixture.sellerOrders[0].id}/status`)
        .set('Authorization', `Bearer ${fixture.sellers[0].token}`)
        .send({ status: 'PROCESSING' })
        .expect(404);

      const unchanged = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        include: { payments: true, sellerOrders: true },
      });
      expect(unchanged.paymentStatus).toBe(PaymentStatus.PENDING);
      expect(
        unchanged.payments.every((payment) => payment.status === PaymentStatus.PENDING),
      ).toBe(true);
      expect(
        unchanged.sellerOrders.every(
          (sellerOrder) => sellerOrder.status === OrderStatus.PLACED,
        ),
      ).toBe(true);
    });

    it('releases only the rejecting seller reservation and supports repeated rejection', async () => {
      const fixture = await createFixture();
      const firstSellerOrder = fixture.sellerOrders.find(
        (sellerOrder) => sellerOrder.sellerId === fixture.sellers[0].sellerId,
      );
      expect(firstSellerOrder).toBeDefined();

      await request(app.getHttpServer())
        .post(`/api/v1/seller/orders/${firstSellerOrder!.id}/reject`)
        .set('Authorization', `Bearer ${fixture.sellers[0].token}`)
        .send({ reason: 'Synthetic item availability issue' })
        .expect(201);

      const firstAttempt = await prisma.sellerOrder.findUniqueOrThrow({
        where: { id: firstSellerOrder!.id },
      });
      expect(firstAttempt.status).toBe(OrderStatus.CANCELLED);
      const parent = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        select: { status: true, paymentStatus: true },
      });
      expect(parent).toEqual({
        status: OrderStatus.PLACED,
        paymentStatus: PaymentStatus.PENDING,
      });

      const inventory = await prisma.inventory.findMany({
        where: { productId: { in: fixture.sellers.map((seller) => seller.productId) } },
      });
      expect(
        inventory.find((item) => item.productId === fixture.sellers[0].productId),
      ).toMatchObject({ quantity: 10, reserved: 0 });
      expect(
        inventory.find((item) => item.productId === fixture.sellers[1].productId),
      ).toMatchObject({ quantity: 10, reserved: 2 });

      const repeated = await request(app.getHttpServer())
        .post(`/api/v1/seller/orders/${firstSellerOrder!.id}/reject`)
        .set('Authorization', `Bearer ${fixture.sellers[0].token}`)
        .send({ reason: 'Synthetic item availability issue' })
        .expect(201);
      expect(repeated.body.idempotent).toBe(true);

      const otherSellerOrder = fixture.sellerOrders.find(
        (sellerOrder) => sellerOrder.sellerId === fixture.sellers[1].sellerId,
      );
      expect(otherSellerOrder).toBeDefined();
      await request(app.getHttpServer())
        .post(`/api/v1/seller/orders/${otherSellerOrder!.id}/reject`)
        .set('Authorization', `Bearer ${fixture.sellers[1].token}`)
        .send({ reason: 'Synthetic item availability issue' })
        .expect(201);

      const cancelled = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        include: { payments: true, sellerOrders: true, inventoryReservations: true },
      });
      expect(cancelled.status).toBe(OrderStatus.CANCELLED);
      expect(cancelled.paymentStatus).toBe(PaymentStatus.FAILED);
      expect(
        cancelled.payments.every((payment) => payment.status === PaymentStatus.FAILED),
      ).toBe(true);
      expect(
        cancelled.sellerOrders.every(
          (sellerOrder) => sellerOrder.status === OrderStatus.CANCELLED,
        ),
      ).toBe(true);
      expect(
        cancelled.inventoryReservations.every(
          (reservation) => reservation.status === InventoryReservationStatus.RELEASED,
        ),
      ).toBe(true);
      expect(
        (await prisma.payment.count({
          where: { orderId: fixture.orderId, status: PaymentStatus.PAID },
        })),
      ).toBe(0);
    });

    it('cancels a pending customer order, releases stock once, and persists history', async () => {
      const fixture = await createFixture();
      const cancellationPath = `/api/v1/customers/me/orders/${fixture.orderId}/cancel`;

      await request(app.getHttpServer())
        .post(cancellationPath)
        .set('Authorization', `Bearer ${fixture.customer.token}`)
        .send({ reason: 'Synthetic customer cancellation' })
        .expect(201);
      const repeated = await request(app.getHttpServer())
        .post(cancellationPath)
        .set('Authorization', `Bearer ${fixture.customer.token}`)
        .send({ reason: 'Synthetic customer cancellation' })
        .expect(201);
      expect(repeated.body.idempotent).toBe(true);

      const refreshed = await request(app.getHttpServer())
        .get(`/api/v1/customers/me/orders/${fixture.orderId}`)
        .set('Authorization', `Bearer ${fixture.customer.token}`)
        .expect(200);
      expect(refreshed.body.status).toBe('cancelled');
      expect(refreshed.body.paymentStatus).toBe('failed');
      expect(
        refreshed.body.sellerOrders.every(
          (sellerOrder: { status: string }) => sellerOrder.status === 'cancelled',
        ),
      ).toBe(true);

      const reservations = await prisma.inventoryReservation.findMany({
        where: { orderId: fixture.orderId },
      });
      expect(
        reservations.every(
          (reservation) => reservation.status === InventoryReservationStatus.RELEASED,
        ),
      ).toBe(true);
      for (const seller of fixture.sellers) {
        const inventory = await prisma.inventory.findUniqueOrThrow({
          where: { productId: seller.productId },
        });
        expect(inventory.quantity).toBe(10);
        expect(inventory.reserved).toBe(0);
        expect(inventory.reserved).toBeLessThanOrEqual(inventory.quantity);
      }
    });

    it('rejects an invalid seller rejection transition without releasing stock', async () => {
      const fixture = await createFixture();
      const sellerOrder = fixture.sellerOrders[0];
      await prisma.sellerOrder.update({
        where: { id: sellerOrder.id },
        data: { status: OrderStatus.CONFIRMED },
      });

      await request(app.getHttpServer())
        .post(`/api/v1/seller/orders/${sellerOrder.id}/reject`)
        .set(
          'Authorization',
          `Bearer ${fixture.sellers.find((seller) => seller.sellerId === sellerOrder.sellerId)!.token}`,
        )
        .send({ reason: 'Invalid transition attempt' })
        .expect(409);

      const inventories = await prisma.inventory.findMany({
        where: { productId: { in: fixture.sellers.map((seller) => seller.productId) } },
      });
      expect(inventories.every((inventory) => inventory.reserved === 2)).toBe(true);
      const order = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
      });
      expect(order.paymentStatus).toBe(PaymentStatus.PENDING);
    });
  },
);
