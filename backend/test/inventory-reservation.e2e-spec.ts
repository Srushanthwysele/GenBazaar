import { EliteAccessService } from '../src/modules/elite-access.service';
import { DeliveryService } from '../src/modules/delivery.service';
import { VerificationDocumentStorageService } from '../src/modules/verification-document-storage.service';
import { ConfigService } from '@nestjs/config';
import {
  BusinessStatus,
  InventoryReservationStatus,
  OrderStatus,
  Prisma,
  PrismaClient,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { CheckoutService } from '../src/modules/checkout.service';
import { InventoryReservationService } from '../src/modules/inventory-reservation.service';
import { PrismaService } from '../src/database/prisma.service';
import { SellersService } from '../src/modules/sellers.service';
import { updateParentOrderStatus } from '../src/modules/parent-order-status';

const databaseUrl = process.env.INVENTORY_TEST_DATABASE_URL;
const describeWithDisposablePostgres = databaseUrl ? describe : describe.skip;

describeWithDisposablePostgres(
  'inventory reservation and parent order status integrity',
  () => {
    let prisma: PrismaClient;
    let reservations: InventoryReservationService;
    let checkout: CheckoutService;
    let sellers: SellersService;

    beforeAll(async () => {
      if (!databaseUrl) return;
      const host = new URL(databaseUrl).hostname;
      if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
        throw new Error(
          'INVENTORY_TEST_DATABASE_URL must point to a local disposable database.',
        );
      }

      prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: databaseUrl }),
      });
      await prisma.$connect();
      reservations = new InventoryReservationService(
        prisma as unknown as PrismaService,
      );
      const config = new ConfigService();
      sellers = new SellersService(
        prisma as unknown as PrismaService,
        new VerificationDocumentStorageService(),
      );
      checkout = new CheckoutService(
        prisma as unknown as PrismaService,
        config,
        new DeliveryService(config),
        reservations,
        new EliteAccessService(prisma as unknown as PrismaService),
      );
    });

    afterAll(async () => {
      await prisma?.$disconnect();
    });

    async function createCheckout(reservationQuantity = 2) {
      const suffix = crypto.randomUUID();
      const customer = await prisma.user.create({
        data: {
          name: 'Synthetic Reservation Customer',
          email: `reservation-customer-${suffix}@example.test`,
          passwordHash: 'synthetic-only',
          status: UserStatus.ACTIVE,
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
        include: { customerProfile: true, addresses: true },
      });
      const category = await prisma.category.create({
        data: {
          name: `Synthetic category ${suffix}`,
          slug: `synthetic-category-${suffix}`,
        },
      });

      const products = [];
      const sellerUserIds: string[] = [];
      for (let index = 0; index < 2; index += 1) {
        const seller = await prisma.sellerProfile.create({
          data: {
            user: {
              create: {
                name: `Synthetic Seller ${index}`,
                email: `reservation-seller-${index}-${suffix}@example.test`,
                passwordHash: 'synthetic-only',
              },
            },
            verificationStatus: VerificationStatus.APPROVED,
            businesses: {
              create: {
                name: `Synthetic Business ${index} ${suffix}`,
                slug: `synthetic-business-${index}-${suffix}`,
                status: BusinessStatus.ACTIVE,
              },
            },
          },
          include: { businesses: true },
        });
        sellerUserIds.push(seller.userId);
        const product = await prisma.product.create({
          data: {
            businessId: seller.businesses[0].id,
            categoryId: category.id,
            name: `Synthetic Product ${index}`,
            slug: `synthetic-product-${index}-${suffix}`,
            price: new Prisma.Decimal(10),
            status: ProductStatus.APPROVED,
            inventory: { create: { quantity: 10 } },
          },
          include: { inventory: true },
        });
        products.push(product);
      }

      const order = await checkout.createCheckout(customer.id, {
        addressId: customer.addresses[0].id,
        items: products.map((product) => ({
          productId: product.id,
          quantity: reservationQuantity,
        })),
      });

      return {
        userId: customer.id,
        addressId: customer.addresses[0].id,
        orderId: order.orderId,
        products,
        sellerUserIds,
      };
    }

    async function expectOrderDeletionBlocked(orderId: string) {
      await expect(
        prisma.order.delete({ where: { id: orderId } }),
      ).rejects.toThrow('InventoryReservation_orderId_fkey');
      expect(
        await prisma.order.findUnique({ where: { id: orderId } }),
      ).not.toBeNull();
    }

    async function expectReservedStock(
      products: Array<{ id: string }>,
      expectedReserved: number,
    ) {
      const inventories = await prisma.inventory.findMany({
        where: { productId: { in: products.map((product) => product.id) } },
        orderBy: { productId: 'asc' },
        select: { quantity: true, reserved: true },
      });
      expect(inventories).toHaveLength(products.length);
      expect(inventories.every((item) => item.quantity === 10)).toBe(true);
      expect(
        inventories.every((item) => item.reserved === expectedReserved),
      ).toBe(true);
      expect(inventories.every((item) => item.reserved <= item.quantity)).toBe(
        true,
      );
    }

    async function expectInventory(
      productId: string,
      expectedQuantity: number,
      expectedReserved: number,
    ) {
      const inventory = await prisma.inventory.findUniqueOrThrow({
        where: { productId },
        select: { quantity: true, reserved: true },
      });
      expect(inventory).toEqual({
        quantity: expectedQuantity,
        reserved: expectedReserved,
      });
      expect(inventory.quantity).toBeGreaterThanOrEqual(inventory.reserved);
    }

    it('reserves multiple products from multiple sellers in one checkout', async () => {
      const fixture = await createCheckout();
      const order = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        include: { sellerOrders: true, inventoryReservations: true },
      });

      expect(order.sellerOrders).toHaveLength(2);
      expect(order.inventoryReservations).toHaveLength(2);
      expect(
        order.inventoryReservations.every(
          (item) => item.status === InventoryReservationStatus.RESERVED,
        ),
      ).toBe(true);
      await expectReservedStock(fixture.products, 2);
    });

    it('sets unpaid reservations to expire after fifteen minutes', async () => {
      const fixture = await createCheckout();
      const reservationsForOrder = await prisma.inventoryReservation.findMany({
        where: { orderId: fixture.orderId },
        select: { expiresAt: true },
      });
      const remainingMilliseconds = reservationsForOrder.map(
        ({ expiresAt }) => expiresAt.getTime() - Date.now(),
      );

      expect(reservationsForOrder).toHaveLength(2);
      expect(
        remainingMilliseconds.every(
          (remaining) =>
            remaining > 14 * 60 * 1000 && remaining <= 15 * 60 * 1000,
        ),
      ).toBe(true);
    });

    it('rejects checkout when the remaining stock is insufficient', async () => {
      const fixture = await createCheckout(7);
      const customer = await prisma.customerProfile.findUniqueOrThrow({
        where: { userId: fixture.userId },
        select: { id: true },
      });
      const orderCount = await prisma.order.count({
        where: { customerId: customer.id },
      });

      await expect(
        checkout.createCheckout(fixture.userId, {
          addressId: fixture.addressId,
          items: [{ productId: fixture.products[0].id, quantity: 4 }],
        }),
      ).rejects.toThrow('Insufficient stock');

      expect(
        await prisma.order.count({ where: { customerId: customer.id } }),
      ).toBe(orderCount);
      await expectInventory(fixture.products[0].id, 10, 7);
    });

    it('prevents concurrent checkouts from overselling available stock', async () => {
      const fixture = await createCheckout();
      const attempts = await Promise.allSettled([
        checkout.createCheckout(fixture.userId, {
          addressId: fixture.addressId,
          items: [{ productId: fixture.products[0].id, quantity: 5 }],
        }),
        checkout.createCheckout(fixture.userId, {
          addressId: fixture.addressId,
          items: [{ productId: fixture.products[0].id, quantity: 5 }],
        }),
      ]);

      expect(
        attempts.filter((attempt) => attempt.status === 'fulfilled'),
      ).toHaveLength(1);
      await expectInventory(fixture.products[0].id, 10, 7);
      const activeReservations = await prisma.inventoryReservation.aggregate({
        where: {
          productId: fixture.products[0].id,
          status: InventoryReservationStatus.RESERVED,
        },
        _sum: { quantity: true },
      });
      expect(activeReservations._sum.quantity).toBe(7);
    });

    it('aggregates seller statuses and serializes concurrent seller updates', async () => {
      const fixture = await createCheckout();
      const sellerOrders = await prisma.sellerOrder.findMany({
        where: { orderId: fixture.orderId },
        orderBy: { sellerId: 'asc' },
        select: { id: true },
      });
      expect(sellerOrders).toHaveLength(2);

      const cases: Array<[OrderStatus, OrderStatus, OrderStatus]> = [
        [OrderStatus.PLACED, OrderStatus.PLACED, OrderStatus.PLACED],
        [
          OrderStatus.PROCESSING,
          OrderStatus.PROCESSING,
          OrderStatus.PROCESSING,
        ],
        [OrderStatus.SHIPPED, OrderStatus.PROCESSING, OrderStatus.PROCESSING],
        [OrderStatus.DELIVERED, OrderStatus.SHIPPED, OrderStatus.SHIPPED],
        [OrderStatus.DELIVERED, OrderStatus.DELIVERED, OrderStatus.DELIVERED],
        [OrderStatus.CANCELLED, OrderStatus.PROCESSING, OrderStatus.PROCESSING],
        [OrderStatus.CANCELLED, OrderStatus.SHIPPED, OrderStatus.SHIPPED],
        [OrderStatus.CANCELLED, OrderStatus.CANCELLED, OrderStatus.CANCELLED],
      ];

      for (const [firstStatus, secondStatus, expectedParentStatus] of cases) {
        const status = await prisma.$transaction(async (tx) => {
          await tx.sellerOrder.update({
            where: { id: sellerOrders[0].id },
            data: { status: firstStatus },
          });
          await tx.sellerOrder.update({
            where: { id: sellerOrders[1].id },
            data: { status: secondStatus },
          });
          return updateParentOrderStatus(tx, fixture.orderId);
        });
        expect(status).toBe(expectedParentStatus);
      }

      await prisma.$transaction(async (tx) => {
        await tx.sellerOrder.updateMany({
          where: { orderId: fixture.orderId },
          data: { status: OrderStatus.PLACED },
        });
        await updateParentOrderStatus(tx, fixture.orderId);
      });
      await Promise.all([
        prisma.$transaction(async (tx) => {
          await tx.$queryRaw(Prisma.sql`
            SELECT "id" FROM "Order"
            WHERE "id" = ${fixture.orderId}::uuid
            FOR UPDATE
          `);
          await tx.sellerOrder.update({
            where: { id: sellerOrders[0].id },
            data: { status: OrderStatus.PROCESSING },
          });
          return updateParentOrderStatus(tx, fixture.orderId);
        }),
        prisma.$transaction(async (tx) => {
          await tx.$queryRaw(Prisma.sql`
            SELECT "id" FROM "Order"
            WHERE "id" = ${fixture.orderId}::uuid
            FOR UPDATE
          `);
          await tx.sellerOrder.update({
            where: { id: sellerOrders[1].id },
            data: { status: OrderStatus.SHIPPED },
          });
          return updateParentOrderStatus(tx, fixture.orderId);
        }),
      ]);
      const parent = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        select: { status: true },
      });
      expect(parent.status).toBe(OrderStatus.PROCESSING);
    });

    it('aggregates expired reservations to a cancelled parent order', async () => {
      const fixture = await createCheckout();
      await prisma.inventoryReservation.updateMany({
        where: { orderId: fixture.orderId },
        data: { expiresAt: new Date(Date.now() - 1_000) },
      });

      await reservations.expireReservations();

      const order = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        include: { sellerOrders: true },
      });
      expect(order.status).toBe(OrderStatus.CANCELLED);
      expect(
        order.sellerOrders.every(
          (sellerOrder) => sellerOrder.status === OrderStatus.CANCELLED,
        ),
      ).toBe(true);
    });

    it('rejects deleting an order with active reservations', async () => {
      const fixture = await createCheckout();

      await expectOrderDeletionBlocked(fixture.orderId);
      expect(
        await prisma.inventoryReservation.count({
          where: {
            orderId: fixture.orderId,
            status: InventoryReservationStatus.RESERVED,
          },
        }),
      ).toBe(2);
      await expectReservedStock(fixture.products, 2);
    });

    it('releases stock once on repeated concurrent cancellation and preserves history', async () => {
      const fixture = await createCheckout();

      await Promise.all([
        checkout.cancelCheckout(fixture.userId, fixture.orderId),
        checkout.cancelCheckout(fixture.userId, fixture.orderId),
      ]);

      const order = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        include: { inventoryReservations: true },
      });
      expect(order.status).toBe(OrderStatus.CANCELLED);
      expect(
        order.inventoryReservations.every(
          (item) => item.status === InventoryReservationStatus.RELEASED,
        ),
      ).toBe(true);
      await expectReservedStock(fixture.products, 0);
      await expectOrderDeletionBlocked(fixture.orderId);
    });

    it('releases expired stock once under concurrent expiry and cancellation', async () => {
      const fixture = await createCheckout();
      await prisma.inventoryReservation.updateMany({
        where: { orderId: fixture.orderId },
        data: { expiresAt: new Date(Date.now() - 1_000) },
      });

      await Promise.all([
        reservations.expireReservations(),
        reservations.expireReservations(),
        checkout.cancelCheckout(fixture.userId, fixture.orderId),
      ]);

      const order = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        include: { inventoryReservations: true },
      });
      expect(order.status).toBe(OrderStatus.CANCELLED);
      expect(
        order.inventoryReservations.every(
          (item) =>
            item.status === InventoryReservationStatus.EXPIRED ||
            item.status === InventoryReservationStatus.RELEASED,
        ),
      ).toBe(true);
      await expectReservedStock(fixture.products, 0);
      await expectOrderDeletionBlocked(fixture.orderId);
    });

    it('does not release confirmed stock and protects confirmed reservation history', async () => {
      const fixture = await createCheckout();
      await prisma.$transaction((tx) =>
        reservations.confirmInTransaction(tx, fixture.orderId),
      );

      const order = await prisma.order.findUniqueOrThrow({
        where: { id: fixture.orderId },
        include: { inventoryReservations: true },
      });
      expect(
        order.inventoryReservations.every(
          (item) => item.status === InventoryReservationStatus.CONFIRMED,
        ),
      ).toBe(true);
      const inventories = await prisma.inventory.findMany({
        where: { productId: { in: fixture.products.map((item) => item.id) } },
      });
      expect(inventories.every((item) => item.quantity === 8)).toBe(true);
      expect(inventories.every((item) => item.reserved === 0)).toBe(true);
      await expectOrderDeletionBlocked(fixture.orderId);
    });

    it('prevents a concurrent order delete from racing cancellation', async () => {
      const fixture = await createCheckout();
      const deleteAttempt = prisma.order
        .delete({ where: { id: fixture.orderId } })
        .then(() => 'deleted')
        .catch(() => 'blocked');
      const cancelAttempt = checkout.cancelCheckout(
        fixture.userId,
        fixture.orderId,
      );

      const [deleteResult] = await Promise.all([deleteAttempt, cancelAttempt]);

      expect(deleteResult).toBe('blocked');
      await expectReservedStock(fixture.products, 0);
      await expectOrderDeletionBlocked(fixture.orderId);
    });

    it('rejects setting stock below active reservations without changing either value', async () => {
      const fixture = await createCheckout(7);

      await expect(
        sellers.updateInventory(
          fixture.sellerUserIds[0],
          fixture.products[0].id,
          {
            quantity: 6,
            operation: 'set',
          },
        ),
      ).rejects.toThrow(
        'Stock cannot be set below the quantity already reserved.',
      );
      await expectInventory(fixture.products[0].id, 10, 7);
    });

    it('rejects a decrease that would make stock lower than active reservations', async () => {
      const fixture = await createCheckout(7);

      await expect(
        sellers.updateInventory(
          fixture.sellerUserIds[0],
          fixture.products[0].id,
          {
            quantity: 4,
            operation: 'decrease',
          },
        ),
      ).rejects.toThrow(
        'Stock cannot be decreased below the quantity already reserved or below zero.',
      );
      await expectInventory(fixture.products[0].id, 10, 7);
    });

    it('allows decreasing stock exactly to the active reservation total', async () => {
      const fixture = await createCheckout(7);

      await sellers.updateInventory(
        fixture.sellerUserIds[0],
        fixture.products[0].id,
        {
          quantity: 3,
          operation: 'decrease',
        },
      );

      await expectInventory(fixture.products[0].id, 7, 7);
    });

    it('allows increasing stock while preserving existing reservations', async () => {
      const fixture = await createCheckout(7);

      await sellers.updateInventory(
        fixture.sellerUserIds[0],
        fixture.products[0].id,
        {
          quantity: 5,
          operation: 'increase',
        },
      );

      await expectInventory(fixture.products[0].id, 15, 7);
    });

    it('allows setting stock when no quantity is reserved', async () => {
      const fixture = await createCheckout();
      await checkout.cancelCheckout(fixture.userId, fixture.orderId);

      await sellers.updateInventory(
        fixture.sellerUserIds[0],
        fixture.products[0].id,
        {
          quantity: 5,
          operation: 'set',
        },
      );

      await expectInventory(fixture.products[0].id, 5, 0);
    });

    it('serializes a seller stock set against a concurrent checkout reservation', async () => {
      const fixture = await createCheckout();
      const product = fixture.products[0];
      const [sellerUpdate, checkoutReservation] = await Promise.allSettled([
        sellers.updateInventory(fixture.sellerUserIds[0], product.id, {
          quantity: 5,
          operation: 'set',
        }),
        checkout.createCheckout(fixture.userId, {
          addressId: fixture.addressId,
          items: [{ productId: product.id, quantity: 4 }],
        }),
      ]);

      expect(
        [sellerUpdate, checkoutReservation].filter(
          (result) => result.status === 'fulfilled',
        ),
      ).toHaveLength(1);
      const inventory = await prisma.inventory.findUniqueOrThrow({
        where: { productId: product.id },
        select: { quantity: true, reserved: true },
      });
      expect(inventory.quantity).toBeGreaterThanOrEqual(inventory.reserved);
    });

    it('does not allow another seller to update a product inventory', async () => {
      const fixture = await createCheckout();

      await expect(
        sellers.updateInventory(
          fixture.sellerUserIds[0],
          fixture.products[1].id,
          {
            quantity: 1,
            operation: 'set',
          },
        ),
      ).rejects.toThrow('Product was not found for this seller.');
      await expectInventory(fixture.products[1].id, 10, 2);
    });
  },
);
