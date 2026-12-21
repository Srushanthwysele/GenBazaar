import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { validate } from 'class-validator';
import { SellersService } from './sellers.service';
import { PrismaService } from '../database/prisma.service';
import { InventoryUpdateDto } from './dto/inventory-update.dto';

describe('SellersService', () => {
  let service: SellersService;
  const prisma = {
    product: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    inventory: {
      upsert: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const fullProduct = {
    id: '00000000-0000-4000-8000-000000000010',
    name: 'Synthetic product',
    description: 'Synthetic description',
    price: 100,
    updatedAt: new Date('2026-12-21T00:00:00Z'),
    images: [{ id: '00000000-0000-4000-8000-000000000011', url: '/synthetic.jpg', altText: 'Synthetic', sortOrder: 0 }],
    inventory: { quantity: 5, reserved: 1 },
    business: { name: 'Synthetic Seller', slug: 'synthetic-seller' },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (callback: (tx: typeof prisma) => unknown) => callback(prisma),
    );
    const module: TestingModule = await Test.createTestingModule({
      providers: [SellersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<SellersService>(SellersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('lists only products owned by the authenticated seller', async () => {
    prisma.product.findMany.mockResolvedValue([fullProduct]);

    await expect(service.listInventory('seller-user-id')).resolves.toEqual([
      expect.objectContaining({
        productId: fullProduct.id,
        availableQuantity: 4,
        stockStatus: 'low_stock',
      }),
    ]);
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          business: { seller: { userId: 'seller-user-id' } },
        },
      }),
    );
  });

  it('retrieves inventory for an owned product', async () => {
    prisma.product.findFirst.mockResolvedValue(fullProduct);

    await expect(
      service.getInventory('seller-user-id', fullProduct.id),
    ).resolves.toMatchObject({
      productId: fullProduct.id,
      quantity: 5,
      availableQuantity: 4,
    });
  });

  it('sets a product quantity atomically', async () => {
    prisma.product.findFirst
      .mockResolvedValueOnce({
        id: fullProduct.id,
        inventory: { id: 'inventory-id', quantity: 5 },
      })
      .mockResolvedValueOnce(fullProduct);
    prisma.inventory.upsert.mockResolvedValue({});

    await expect(
      service.updateInventory('seller-user-id', fullProduct.id, {
        quantity: 25,
        operation: 'set',
      }),
    ).resolves.toMatchObject({ productId: fullProduct.id });
    expect(prisma.inventory.upsert).toHaveBeenCalledWith({
      where: { productId: fullProduct.id },
      create: { productId: fullProduct.id, quantity: 25 },
      update: { quantity: 25 },
    });
  });

  it('uses an atomic guarded decrement for reducing stock', async () => {
    prisma.product.findFirst
      .mockResolvedValueOnce({
        id: fullProduct.id,
        inventory: { id: 'inventory-id', quantity: 5 },
      })
      .mockResolvedValueOnce(fullProduct);
    prisma.inventory.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      service.updateInventory('seller-user-id', fullProduct.id, {
        quantity: 2,
        operation: 'decrease',
      }),
    ).resolves.toMatchObject({ productId: fullProduct.id });
    expect(prisma.inventory.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'inventory-id',
        productId: fullProduct.id,
        quantity: { gte: 2 },
      },
      data: { quantity: { decrement: 2 } },
    });
  });

  it('rejects a decrease that cannot be satisfied', async () => {
    prisma.product.findFirst.mockResolvedValueOnce({
      id: fullProduct.id,
      inventory: { id: 'inventory-id', quantity: 1 },
    });
    prisma.inventory.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.updateInventory('seller-user-id', fullProduct.id, {
        quantity: 2,
        operation: 'decrease',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects cross-seller product access', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(
      service.getInventory('seller-user-id', fullProduct.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects negative inventory quantities through DTO validation', async () => {
    const input = new InventoryUpdateDto();
    input.quantity = -1;
    input.operation = 'set';

    const errors = await validate(input);
    expect(errors.some((error) => error.property === 'quantity')).toBe(true);
  });
});
