import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { validate } from 'class-validator';
import { SellersService } from './sellers.service';
import { PrismaService } from '../database/prisma.service';
import { InventoryUpdateDto } from './dto/inventory-update.dto';
import { VerificationDocumentStorageService } from './verification-document-storage.service';

describe('SellersService', () => {
  let service: SellersService;
  const prisma = {
    product: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    inventory: {
      findUnique: jest.fn(),
    },
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
  };
  const fullProduct = {
    id: '00000000-0000-4000-8000-000000000010',
    name: 'Synthetic product',
    description: 'Synthetic description',
    price: 100,
    updatedAt: new Date('2026-12-21T00:00:00Z'),
    images: [
      {
        id: '00000000-0000-4000-8000-000000000011',
        url: '/synthetic.jpg',
        altText: 'Synthetic',
        sortOrder: 0,
      },
    ],
    inventory: { quantity: 5, reserved: 1 },
    business: { name: 'Synthetic Seller', slug: 'synthetic-seller' },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (callback: (tx: typeof prisma) => unknown) => callback(prisma),
    );
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SellersService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: VerificationDocumentStorageService,
          useValue: { save: jest.fn(), remove: jest.fn(), stream: jest.fn() },
        },
      ],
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
      })
      .mockResolvedValueOnce(fullProduct);
    prisma.$queryRaw.mockResolvedValue([{ id: 'inventory-id' }]);

    await expect(
      service.updateInventory('seller-user-id', fullProduct.id, {
        quantity: 25,
        operation: 'set',
      }),
    ).resolves.toMatchObject({ productId: fullProduct.id });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('rejects setting quantity below existing reservations', async () => {
    prisma.product.findFirst.mockResolvedValueOnce({ id: fullProduct.id });
    prisma.$queryRaw.mockResolvedValue([]);

    await expect(
      service.updateInventory('seller-user-id', fullProduct.id, {
        quantity: 0,
        operation: 'set',
      }),
    ).rejects.toThrow(
      'Stock cannot be set below the quantity already reserved.',
    );
  });

  it('uses an atomic guarded update for reducing stock', async () => {
    prisma.product.findFirst
      .mockResolvedValueOnce({ id: fullProduct.id })
      .mockResolvedValueOnce(fullProduct);
    prisma.$queryRaw.mockResolvedValue([{ id: 'inventory-id' }]);

    await expect(
      service.updateInventory('seller-user-id', fullProduct.id, {
        quantity: 2,
        operation: 'decrease',
      }),
    ).resolves.toMatchObject({ productId: fullProduct.id });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('rejects a decrease that would reduce stock below reservations', async () => {
    prisma.product.findFirst.mockResolvedValueOnce({ id: fullProduct.id });
    prisma.$queryRaw.mockResolvedValue([]);

    await expect(
      service.updateInventory('seller-user-id', fullProduct.id, {
        quantity: 4,
        operation: 'decrease',
      }),
    ).rejects.toThrow(
      'Stock cannot be decreased below the quantity already reserved or below zero.',
    );
  });

  it('increments inventory atomically without violating reservation or integer limits', async () => {
    prisma.product.findFirst
      .mockResolvedValueOnce({ id: fullProduct.id })
      .mockResolvedValueOnce(fullProduct);
    prisma.$queryRaw.mockResolvedValue([{ id: 'inventory-id' }]);

    await expect(
      service.updateInventory('seller-user-id', fullProduct.id, {
        quantity: 5,
        operation: 'increase',
      }),
    ).resolves.toMatchObject({ productId: fullProduct.id });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('reports an increase that would exceed the integer limit', async () => {
    prisma.product.findFirst.mockResolvedValueOnce({ id: fullProduct.id });
    prisma.$queryRaw.mockResolvedValue([]);
    prisma.inventory.findUnique.mockResolvedValue({
      quantity: 2_147_483_646,
      reserved: 1,
    });

    await expect(
      service.updateInventory('seller-user-id', fullProduct.id, {
        quantity: 2,
        operation: 'increase',
      }),
    ).rejects.toThrow('The stock quantity exceeds the supported maximum.');
  });

  it('rejects cross-seller product access', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(
      service.getInventory('seller-user-id', fullProduct.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects cross-seller inventory updates', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(
      service.updateInventory('another-seller-user-id', fullProduct.id, {
        quantity: 1,
        operation: 'increase',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects negative inventory quantities through DTO validation', async () => {
    const input = new InventoryUpdateDto();
    input.quantity = -1;
    input.operation = 'set';

    const errors = await validate(input);
    expect(errors.some((error) => error.property === 'quantity')).toBe(true);
  });
});
