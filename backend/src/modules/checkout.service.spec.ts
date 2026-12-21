import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { CheckoutService } from './checkout.service';
import { PrismaService } from '../database/prisma.service';
import { InventoryReservationService } from './inventory-reservation.service';

const userId = '00000000-0000-4000-8000-000000000001';
const customerId = '00000000-0000-4000-8000-000000000002';
const addressId = '00000000-0000-4000-8000-000000000003';
const productId = '00000000-0000-4000-8000-000000000004';
const cartId = '00000000-0000-4000-8000-000000000005';
const cartUpdatedAt = new Date('2026-12-21T10:00:00.000Z');

type MockTransaction = {
  cart: {
    findUnique: jest.Mock;
    findUniqueOrThrow: jest.Mock;
    update: jest.Mock;
  };
  cartItem: { findMany: jest.Mock; deleteMany: jest.Mock };
  order: { create: jest.Mock };
  sellerOrder: { create: jest.Mock };
  orderItem: { createMany: jest.Mock };
  payment: { create: jest.Mock };
  $queryRaw: jest.Mock;
};

type MockPrisma = {
  customerProfile: { findUnique: jest.Mock };
  address: { findFirst: jest.Mock };
  product: { findMany: jest.Mock };
  $transaction: jest.Mock;
};

describe('CheckoutService', () => {
  let service: CheckoutService;
  let tx: MockTransaction;
  let prisma: MockPrisma;
  let reservations: {
    expireReservations: jest.Mock;
    reserveInTransaction: jest.Mock;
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
      order: { create: jest.fn().mockResolvedValue({}) },
      sellerOrder: { create: jest.fn().mockResolvedValue({}) },
      orderItem: { createMany: jest.fn().mockResolvedValue({ count: 1 }) },
      payment: { create: jest.fn().mockResolvedValue({}) },
      $queryRaw: jest.fn().mockResolvedValue([]),
    };
    prisma = {
      customerProfile: {
        findUnique: jest.fn().mockResolvedValue({ id: customerId }),
      },
      address: { findFirst: jest.fn().mockResolvedValue({ id: addressId }) },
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
        (callback: (transaction: MockTransaction) => unknown) => callback(tx),
      ),
    };
    reservations = {
      expireReservations: jest.fn().mockResolvedValue(0),
      reserveInTransaction: jest.fn().mockResolvedValue(undefined),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CheckoutService,
        { provide: PrismaService, useValue: prisma },
        { provide: InventoryReservationService, useValue: reservations },
        { provide: ConfigService, useValue: { get: jest.fn(() => 900) } },
      ],
    }).compile();

    service = module.get<CheckoutService>(CheckoutService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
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
});
