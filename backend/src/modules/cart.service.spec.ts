import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { CartService } from './cart.service';
import { EliteAccessService } from './elite-access.service';

const userId = '00000000-0000-4000-8000-000000000001';
const customerId = '00000000-0000-4000-8000-000000000002';
const cartId = '00000000-0000-4000-8000-000000000003';
const productId = '00000000-0000-4000-8000-000000000004';
const cartItemId = '00000000-0000-4000-8000-000000000005';
const updatedAt = new Date('2026-12-21T10:00:00.000Z');

function makeProduct(overrides: Record<string, unknown> = {}) {
  return {
    id: productId,
    name: 'Synthetic product',
    description: 'Synthetic description',
    price: new Prisma.Decimal('10.25'),
    status: 'APPROVED',
    inventory: { quantity: 6, reserved: 2 },
    images: [
      { id: 'image-1', url: '/synthetic.jpg', altText: null, sortOrder: 0 },
    ],
    business: {
      name: 'Synthetic seller',
      slug: 'synthetic-seller',
      status: 'ACTIVE',
      seller: {
        verificationStatus: 'APPROVED',
        user: { status: 'ACTIVE' },
      },
    },
    category: {
      name: 'Synthetic category',
      slug: 'synthetic-category',
      active: true,
      parentId: null,
      parent: null,
    },
    ...overrides,
  };
}

function makeCartRecord(quantity = 2) {
  return {
    id: cartId,
    updatedAt,
    items: [
      {
        id: cartItemId,
        productId,
        quantity,
        product: makeProduct(),
      },
    ],
  };
}

function createService() {
  const tx = {
    customerProfile: {
      findUnique: jest.fn().mockResolvedValue({ id: customerId }),
    },
    cart: {
      findUnique: jest.fn().mockResolvedValue({ id: cartId }),
      findUniqueOrThrow: jest
        .fn()
        .mockResolvedValueOnce({ id: cartId, updatedAt })
        .mockResolvedValueOnce(makeCartRecord()),
      upsert: jest.fn().mockResolvedValue({ id: cartId }),
      create: jest.fn(),
      update: jest.fn().mockResolvedValue({ id: cartId }),
    },
    cartItem: {
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: cartItemId }),
      update: jest.fn().mockResolvedValue({ id: cartItemId }),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    product: {
      findFirst: jest.fn().mockResolvedValue(makeProduct()),
      findMany: jest.fn().mockResolvedValue([makeProduct()]),
    },
    $queryRaw: jest.fn().mockResolvedValue([{ id: cartId }]),
  };
  const prisma = {
    ...tx,
    $transaction: jest.fn((callback: (transaction: typeof tx) => unknown) =>
      callback(tx),
    ),
  };
  return {
    service: new CartService(prisma as unknown as PrismaService, {
      canAccess: jest.fn().mockResolvedValue(true),
      assertProductAccess: jest.fn().mockResolvedValue(undefined),
    } as unknown as EliteAccessService),
    prisma,
    tx,
  };
}

describe('CartService', () => {
  it('creates an item using current server stock and price', async () => {
    const { service, tx } = createService();

    const cart = await service.addItem(userId, { productId, quantity: 2 });

    expect(tx.cart.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { customerId } }),
    );
    expect(tx.$queryRaw).toHaveBeenCalled();
    expect(tx.cartItem.create).toHaveBeenCalledWith({
      data: { cartId, productId, quantity: 2 },
    });
    expect(cart.items[0]).toMatchObject({
      productId,
      price: 10.25,
      stock: 4,
      quantity: 2,
      canFulfill: true,
    });
    expect(cart.subtotal).toBe(20.5);
    expect(cart.total).toBe(20.5);
  });

  it('merges repeated guest products into one server cart item', async () => {
    const { service, tx } = createService();

    await service.synchronizeGuestCart(userId, {
      items: [
        { productId, quantity: 1 },
        { productId, quantity: 2 },
      ],
    });

    expect(tx.cartItem.create).toHaveBeenCalledWith({
      data: { cartId, productId, quantity: 3 },
    });
    expect(tx.cartItem.create).toHaveBeenCalledTimes(1);
  });

  it('rejects quantities exceeding quantity minus reserved stock', async () => {
    const { service, tx } = createService();
    tx.product.findFirst.mockResolvedValue(
      makeProduct({ inventory: { quantity: 5, reserved: 3 } }),
    );

    await expect(
      service.addItem(userId, { productId, quantity: 3 }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.cartItem.create).not.toHaveBeenCalled();
  });

  it('does not present a child category product as available when its parent is inactive', async () => {
    const { service, tx } = createService();
    tx.cart.findUnique.mockResolvedValue({
      ...makeCartRecord(),
      items: [
        {
          ...makeCartRecord().items[0],
          product: makeProduct({
            category: {
              name: 'Synthetic subcategory',
              slug: 'synthetic-subcategory',
              active: true,
              parentId: 'parent-category',
              parent: { active: false },
            },
          }),
        },
      ],
    });

    const cart = await service.getCart(userId);

    expect(cart.items[0]).toMatchObject({
      availability: 'unavailable',
      inStock: false,
      canFulfill: false,
    });
  });

  it('rejects stale quantity updates rather than overwriting another device', async () => {
    const { service, tx } = createService();

    await expect(
      service.updateItem(userId, cartItemId, {
        quantity: 1,
        expectedCartUpdatedAt: '2026-12-21T09:59:59.000Z',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.cartItem.findFirst).not.toHaveBeenCalled();
    expect(tx.cartItem.update).not.toHaveBeenCalled();
  });

  it('checks item ownership using the cart derived from the JWT user', async () => {
    const { service, tx } = createService();
    tx.cartItem.findFirst.mockResolvedValue(null);

    await expect(service.removeItem(userId, cartItemId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(tx.customerProfile.findUnique).toHaveBeenCalledWith({
      where: { userId },
      select: { id: true },
    });
    expect(tx.cartItem.findFirst).toHaveBeenCalledWith({
      where: { id: cartItemId, cartId },
      select: { id: true },
    });
  });

  it('clears all items only when the expected cart version is current', async () => {
    const { service, tx } = createService();

    await service.clearCart(userId, updatedAt.toISOString());

    expect(tx.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { cartId },
    });
  });

  it('rejects a stale clear request without deleting newer cart items', async () => {
    const { service, tx } = createService();

    await expect(
      service.clearCart(userId, '2026-12-21T09:59:59.000Z'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.cartItem.deleteMany).not.toHaveBeenCalled();
  });
});
