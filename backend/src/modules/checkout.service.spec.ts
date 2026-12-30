import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { OrderStatus, PaymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { CheckoutService } from './checkout.service';
import { DeliveryService } from './delivery.service';
import { InventoryReservationService } from './inventory-reservation.service';
import { EliteAccessService } from './elite-access.service';

describe('CheckoutService', () => {
  let service: CheckoutService;
  let canAccessElite: jest.Mock;
  let configValues: Record<string, string>;
  let transaction: {
    $queryRaw: jest.Mock;
    customerProfile: { findUnique: jest.Mock };
    address: { findFirst: jest.Mock };
    product: { findMany: jest.Mock };
    shoppingGroup: { findUnique: jest.Mock };
    shoppingGroupMember: { findFirst: jest.Mock };
    groupCartItem: { findMany: jest.Mock };
    groupDiscountTier: { findFirst: jest.Mock };
  };

  beforeEach(async () => {
    configValues = {
      DELIVERY_SERVICEABLE_PINCODES: '560001',
      DELIVERY_FEE_INR: '35',
      DELIVERY_ESTIMATE_DAYS: '3',
      CASH_ON_DELIVERY_ENABLED: 'true',
    };
    transaction = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'group-1' }]),
      customerProfile: { findUnique: jest.fn().mockResolvedValue({ id: 'customer-1' }) },
      address: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'address-1',
          userId: 'user-1',
          postalCode: '560001',
          line1: '12 Main Road',
          line2: 'Indiranagar',
          landmark: null,
          city: 'Bengaluru',
          state: 'Karnataka',
        }),
      },
      product: { findMany: jest.fn().mockResolvedValue([{
        id: 'product-1',
        name: 'Local product',
        price: '12.50',
        business: { name: 'Local seller', slug: 'local-seller', sellerId: 'seller-1' },
        images: [],
        inventory: { id: 'inventory-1', quantity: 5, reserved: 1 },
        variants: [],
      }]) },
      shoppingGroup: {
        findUnique: jest.fn().mockResolvedValue({
          ownerId: 'user-1',
          status: 'ACTIVE',
        }),
      },
      shoppingGroupMember: {
        findFirst: jest.fn().mockResolvedValue({ id: 'member-1' }),
      },
      groupCartItem: {
        findMany: jest.fn().mockResolvedValue([{
          productId: 'product-1',
          variantId: null,
          contributions: [{ quantity: 2 }],
        }]),
      },
      groupDiscountTier: {
        findFirst: jest.fn().mockResolvedValue({
          discountPercent: new Prisma.Decimal(5),
        }),
      },
    };
    canAccessElite = jest.fn().mockResolvedValue(true);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CheckoutService,
        DeliveryService,
        {
          provide: ConfigService,
          useValue: { get: jest.fn((key: string) => configValues[key]) },
        },
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) => callback(transaction)),
          },
        },
        {
          provide: InventoryReservationService,
          useValue: {
            expireReservations: jest.fn().mockResolvedValue(0),
            reserveInTransaction: jest.fn().mockResolvedValue(undefined),
            releaseInTransaction: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: EliteAccessService,
          useValue: {
            canAccess: canAccessElite,
          },
        },
      ],
    }).compile();

    service = module.get<CheckoutService>(CheckoutService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('marks unconfigured payment providers unavailable and gates COD on serviceability', () => {
    configValues.CASH_ON_DELIVERY_ENABLED = 'false';
    const result = service.options('560001');

    expect(result.paymentMethods.filter((method) => method.available)).toHaveLength(0);
    expect(result.delivery.serviceable).toBe(true);
    expect(result.delivery.fee).toBe(35);
  });

  it('builds a quote from current server prices and configured delivery charges', async () => {
    const result = await service.quote('user-1', {
      addressId: 'address-1',
      items: [{ productId: 'product-1', quantity: 2 }],
    });

    expect(result.summary).toMatchObject({
      price: 25,
      subtotal: 25,
      deliveryFee: 35,
      total: 60,
      couponDiscount: 0,
      platformFee: 0,
      handlingFee: 0,
      convenienceFee: 0,
    });
    expect(result.lines[0].unitPrice).toBe(12.5);
  });

  it('quotes the merged circle cart with a server-configured discount', async () => {
    const result = await service.quoteGroup('user-1', 'group-1', 'address-1');

    expect(result).toMatchObject({
      subtotal: 25,
      discount: 1.25,
      discountPercent: 5,
      deliveryFee: 35,
      total: 58.75,
    });
    expect(transaction.groupCartItem.findMany).toHaveBeenCalled();
    expect(transaction.groupDiscountTier.findFirst).toHaveBeenCalled();
  });

  it('rejects a coupon that has no server-side checkout configuration', async () => {
    await expect(service.quote('user-1', {
      addressId: 'address-1',
      items: [{ productId: 'product-1', quantity: 1 }],
      couponCode: 'LOCAL10',
    })).rejects.toThrow('Coupons are not currently configured');
  });

  it('rejects quantities exceeding current available inventory', async () => {
    await expect(service.quote('user-1', {
      addressId: 'address-1',
      items: [{ productId: 'product-1', quantity: 5 }],
    })).rejects.toThrow('Only 4 of Local product are available.');
  });

  it('rejects checkout of Luxury products when Elite access is restricted', async () => {
    canAccessElite.mockResolvedValue(false);
    transaction.product.findMany.mockResolvedValue([{
      id: 'product-1',
      name: 'Luxury product',
      price: '12.50',
      sellerMetadata: { collectionTier: 'LUXURY' },
      business: { name: 'Local seller', slug: 'local-seller', sellerId: 'seller-1' },
      images: [],
      inventory: { id: 'inventory-1', quantity: 5, reserved: 1 },
      variants: [],
    }]);

    await expect(service.quote('user-1', {
      addressId: 'address-1',
      items: [{ productId: 'product-1', quantity: 1 }],
    })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('does not claim delivery serviceability without configured PIN codes', () => {
    configValues.DELIVERY_SERVICEABLE_PINCODES = '';
    expect(service.options('560001').delivery).toMatchObject({
      configured: false,
      serviceable: false,
      fee: null,
    });
  });

  const userId = '00000000-0000-4000-8000-000000000001';
  const customerId = '00000000-0000-4000-8000-000000000002';
  const addressId = '00000000-0000-4000-8000-000000000003';
  const productId = '00000000-0000-4000-8000-000000000004';
  const cartId = '00000000-0000-4000-8000-000000000005';
  const cartUpdatedAt = new Date('2026-12-21T10:00:00.000Z');

  describe('CheckoutService cart checkout', () => {
    let service: CheckoutService;
    let tx: {
      cart: {
        findUnique: jest.Mock;
        findUniqueOrThrow: jest.Mock;
        update: jest.Mock;
      };
      cartItem: { findMany: jest.Mock; deleteMany: jest.Mock };
      order: {
        create: jest.Mock;
        findFirst: jest.Mock;
        update: jest.Mock;
      };
      sellerOrder: {
        create: jest.Mock;
        updateMany: jest.Mock;
        findMany: jest.Mock;
      };
      orderItem: { createMany: jest.Mock };
      payment: { create: jest.Mock; updateMany: jest.Mock };
      auditLog: { create: jest.Mock };
      $queryRaw: jest.Mock;
    };
    let reservations: {
      expireReservations: jest.Mock;
      reserveInTransaction: jest.Mock;
      releaseInTransaction: jest.Mock;
    };
    let prisma: {
      customerProfile: { findUnique: jest.Mock };
      address: { findFirst: jest.Mock };
      order: { findFirst: jest.Mock };
      product: { findMany: jest.Mock };
      $transaction: jest.Mock;
    };

    beforeEach(async () => {
      tx = {
        cart: {
          findUnique: jest.fn().mockResolvedValue({ id: cartId }),
          findUniqueOrThrow: jest.fn().mockResolvedValue({
            id: cartId,
            updatedAt: cartUpdatedAt,
          }),
          update: jest.fn().mockResolvedValue({ id: cartId }),
        },
        cartItem: {
          findMany: jest.fn().mockResolvedValue([{ productId, quantity: 2 }]),
          deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        },
        order: {
          create: jest.fn().mockResolvedValue({}),
          findFirst: jest.fn().mockResolvedValue({
            status: OrderStatus.PLACED,
            paymentStatus: PaymentStatus.PENDING,
          }),
          update: jest.fn().mockResolvedValue({}),
        },
        sellerOrder: {
          create: jest.fn().mockResolvedValue({}),
          updateMany: jest.fn().mockResolvedValue({ count: 1 }),
          findMany: jest
            .fn()
            .mockResolvedValue([{ status: OrderStatus.CANCELLED }]),
        },
        orderItem: { createMany: jest.fn().mockResolvedValue({ count: 1 }) },
        payment: {
          create: jest.fn().mockResolvedValue({}),
          updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        },
        auditLog: { create: jest.fn().mockResolvedValue({}) },
        $queryRaw: jest.fn().mockResolvedValue([]),
      };
      prisma = {
        customerProfile: {
          findUnique: jest.fn().mockResolvedValue({ id: customerId }),
        },
        address: { findFirst: jest.fn().mockResolvedValue({ id: addressId }) },
        order: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'order-id',
            status: OrderStatus.PLACED,
            paymentStatus: PaymentStatus.PENDING,
          }),
        },
        product: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: productId,
              name: 'Synthetic product',
              price: new Prisma.Decimal('25.50'),
              businessId: '00000000-0000-4000-8000-000000000007',
              business: {
                sellerId: '00000000-0000-4000-8000-000000000008',
              },
            },
          ]),
        },
        $transaction: jest.fn(
          (callback: (transaction: typeof tx) => unknown) => callback(tx),
        ),
      };
      reservations = {
        expireReservations: jest.fn().mockResolvedValue(0),
        reserveInTransaction: jest.fn().mockResolvedValue(undefined),
        releaseInTransaction: jest.fn().mockResolvedValue(undefined),
      };
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          CheckoutService,
          { provide: PrismaService, useValue: prisma },
          { provide: InventoryReservationService, useValue: reservations },
          { provide: DeliveryService, useValue: {} },
          { provide: ConfigService, useValue: { get: jest.fn(() => 900) } },
          {
            provide: EliteAccessService,
            useValue: { canAccess: jest.fn().mockResolvedValue(true) },
          },
        ],
      }).compile();

      service = module.get<CheckoutService>(CheckoutService);
    });

    it('removes only the checked-out cart rows in the successful checkout transaction', async () => {
      const result = await service.createCheckout(userId, {
        addressId,
        expectedCartUpdatedAt: cartUpdatedAt.toISOString(),
        items: [{ productId, quantity: 2 }],
      });

      expect(result).toMatchObject({ subtotal: 51, total: 51 });
      expect(tx.cartItem.deleteMany).toHaveBeenCalledWith({
        where: { cartId, productId: { in: [productId] }, variantId: null },
      });
      expect(tx.cart.update).toHaveBeenCalledTimes(1);
      expect(reservations.reserveInTransaction).toHaveBeenCalled();
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            category: {
              is: {
                active: true,
                OR: [{ parentId: null }, { parent: { is: { active: true } } }],
              },
            },
          }),
        }),
      );
    });

    it('rejects a stale cart version before creating an order or reserving inventory', async () => {
      tx.cart.findUniqueOrThrow.mockResolvedValueOnce({
        id: cartId,
        updatedAt: new Date(cartUpdatedAt.getTime() + 1),
      });

      await expect(
        service.createCheckout(userId, {
          addressId,
          expectedCartUpdatedAt: cartUpdatedAt.toISOString(),
          items: [{ productId, quantity: 2 }],
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.order.create).not.toHaveBeenCalled();
      expect(tx.cartItem.deleteMany).not.toHaveBeenCalled();
      expect(reservations.reserveInTransaction).not.toHaveBeenCalled();
    });

    it('cancels only unpaid pending orders and records the customer reason', async () => {
      tx.$queryRaw.mockResolvedValue([{ id: 'order-id' }]);

      await expect(
        service.cancelCheckout(userId, 'order-id', 'Customer changed their mind'),
      ).resolves.toMatchObject({ status: 'cancelled' });

      expect(reservations.releaseInTransaction).toHaveBeenCalledWith(
        tx,
        'order-id',
        'RELEASED',
      );
      expect(tx.order.update).toHaveBeenCalledWith({
        where: { id: 'order-id' },
        data: { paymentStatus: PaymentStatus.FAILED },
      });
      expect(tx.order.update).toHaveBeenCalledWith({
        where: { id: 'order-id' },
        data: { status: OrderStatus.CANCELLED },
      });
      expect(tx.sellerOrder.updateMany).toHaveBeenCalledWith({
        where: { orderId: 'order-id' },
        data: { status: OrderStatus.CANCELLED },
      });
      expect(tx.auditLog.create).toHaveBeenCalledWith({
        data: {
          actorId: userId,
          action: 'Customer cancelled pending checkout',
          record: 'order-id',
          details: 'Customer changed their mind',
        },
      });
    });

    it('does not release reservations for a confirmed or paid order', async () => {
      prisma.order.findFirst.mockResolvedValueOnce({
        id: 'order-id',
        status: OrderStatus.CONFIRMED,
        paymentStatus: PaymentStatus.PAID,
      });

      await expect(
        service.cancelCheckout(userId, 'order-id'),
      ).rejects.toThrow('A confirmed order cannot be cancelled by this workflow.');
      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(reservations.releaseInTransaction).not.toHaveBeenCalled();
    });
  });
});
