import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ProductStatus } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { SellerProductDto } from './dto/seller-product.dto';
import { SellerProductsService } from './seller-products.service';

const sellerId = '00000000-0000-4000-8000-000000000001';
const productId = '00000000-0000-4000-8000-000000000010';
const categoryId = '00000000-0000-4000-8000-000000000020';

function product(status: ProductStatus = ProductStatus.DRAFT) {
  return {
    id: productId,
    sellerId,
    name: 'Synthetic listing',
    description: 'Synthetic description',
    categoryId,
    category: { id: categoryId, name: 'Synthetic category', parentId: null, parent: null },
    price: 100,
    status,
    images: [],
    inventory: { quantity: 5, reserved: 2 },
    variants: [],
    sellerMetadata: {
      brand: 'Synthetic brand',
      adminReviewReason: 'Synthetic correction reason',
    },
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    business: {
      seller: { userId: sellerId },
      status: 'ACTIVE',
    },
  };
}

describe('SellerProductsService', () => {
  let service: SellerProductsService;
  const tx = {
    business: { findFirst: jest.fn() },
    category: { findFirst: jest.fn() },
    product: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    productVariant: {
      findUnique: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    $queryRaw: jest.fn(),
  };
  const prisma = {
    product: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (callback: (transaction: typeof tx) => unknown) => callback(tx),
    );
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SellerProductsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(SellerProductsService);
  });

  it('lists only products owned by the authenticated seller and returns reserved-aware stock', async () => {
    prisma.product.findMany.mockResolvedValue([product()]);

    await expect(service.list(sellerId)).resolves.toEqual([
      expect.objectContaining({
        id: productId,
        sellerId,
        inventory: { quantity: 5, reserved: 2, availableQuantity: 3 },
        reviewReason: 'Synthetic correction reason',
      }),
    ]);
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { business: { seller: { userId: sellerId } } },
      }),
    );
  });

  it('creates a pending listing for review under the seller business from JWT identity', async () => {
    const createdProduct = product(ProductStatus.PENDING);
    tx.business.findFirst.mockResolvedValue({ id: '00000000-0000-4000-8000-000000000030' });
    tx.category.findFirst.mockResolvedValue({
      id: categoryId,
      active: true,
      parentId: null,
      parent: null,
    });
    tx.product.create.mockResolvedValue({ id: productId });
    tx.product.findUniqueOrThrow.mockResolvedValue(createdProduct);

    await service.create(sellerId, {
      name: 'Synthetic listing',
      description: 'Synthetic description',
      categoryId,
      price: 100,
      quantity: 5,
      images: [
        {
          url: `/media/products/${sellerId}/00000000-0000-4000-8000-000000000099.jpg`,
        },
      ],
      submitForReview: true,
    });

    expect(tx.product.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          businessId: '00000000-0000-4000-8000-000000000030',
          status: ProductStatus.PENDING,
          inventory: { create: { quantity: 5 } },
        }),
      }),
    );
  });

  it('does not allow a seller to update a product owned by someone else', async () => {
    tx.product.findFirst.mockResolvedValue(null);

    await expect(
      service.update(sellerId, productId, {
        name: 'Attempted cross-seller edit',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(tx.product.update).not.toHaveBeenCalled();
  });

  it('does not allow a price update to exceed an existing MRP', async () => {
    tx.product.findFirst.mockResolvedValue({
      ...product(),
      sellerMetadata: { mrp: 100 },
    });

    await expect(
      service.update(sellerId, productId, { price: 150 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.product.update).not.toHaveBeenCalled();
  });

  it('blocks activation unless the product was seller-paused after approval', async () => {
    prisma.product.findFirst.mockResolvedValue({
      id: productId,
      status: ProductStatus.INACTIVE,
      business: {
        status: 'ACTIVE',
        seller: {
          verificationStatus: 'APPROVED',
          user: { status: 'ACTIVE' },
        },
      },
    });

    await expect(
      service.setStatus(sellerId, productId, 'active'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.product.updateMany).not.toHaveBeenCalled();
  });

  it('reactivates only eligible seller-paused products', async () => {
    prisma.product.findFirst
      .mockResolvedValueOnce({
        id: productId,
        status: ProductStatus.PAUSED,
        business: {
          status: 'ACTIVE',
          seller: {
            verificationStatus: 'APPROVED',
            user: { status: 'ACTIVE' },
          },
        },
      })
      .mockResolvedValueOnce(product(ProductStatus.APPROVED));
    prisma.product.updateMany.mockResolvedValue({ count: 1 });

    await service.setStatus(sellerId, productId, 'active');

    expect(prisma.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: ProductStatus.PAUSED,
          business: expect.objectContaining({ status: 'ACTIVE' }),
        }),
        data: { status: ProductStatus.APPROVED },
      }),
    );
  });

  it.each([
    ['SUSPENDED', 'APPROVED', 'ACTIVE', 'Seller account status is suspended'],
    ['ACTIVE', 'PENDING', 'ACTIVE', 'Seller verification status is pending'],
    ['ACTIVE', 'APPROVED', 'DRAFT', 'Business status is draft'],
  ])(
    'returns the exact blocking eligibility for account=%s verification=%s business=%s',
    async (accountStatus, verificationStatus, businessStatus, expectedMessage) => {
      prisma.product.findFirst.mockResolvedValue({
        id: productId,
        status: ProductStatus.PAUSED,
        business: {
          status: businessStatus,
          seller: {
            verificationStatus,
            user: { status: accountStatus },
          },
        },
      });

      await expect(
        service.setStatus(sellerId, productId, 'active'),
      ).rejects.toThrow(expectedMessage);
      expect(prisma.product.updateMany).not.toHaveBeenCalled();
    },
  );

  it('pauses approved products without changing their inventory', async () => {
    prisma.product.findFirst
      .mockResolvedValueOnce({
        id: productId,
        status: ProductStatus.APPROVED,
        business: {
          status: 'ACTIVE',
          seller: {
            verificationStatus: 'APPROVED',
            user: { status: 'ACTIVE' },
          },
        },
      })
      .mockResolvedValueOnce(product(ProductStatus.PAUSED));
    prisma.product.updateMany.mockResolvedValue({ count: 1 });

    await service.setStatus(sellerId, productId, 'inactive');

    expect(prisma.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: ProductStatus.APPROVED }),
        data: { status: ProductStatus.PAUSED },
      }),
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('archives products without deleting order-referenced rows', async () => {
    prisma.product.updateMany.mockResolvedValue({ count: 1 });
    prisma.product.findFirst.mockResolvedValue(product(ProductStatus.ARCHIVED));

    await service.archive(sellerId, productId);

    expect(prisma.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          business: { seller: { userId: sellerId } },
        }),
        data: { status: ProductStatus.ARCHIVED },
      }),
    );
  });

  it('rejects stock reductions below reserved quantity within the product update transaction', async () => {
    tx.product.findFirst.mockResolvedValue({
      ...product(),
      variants: [],
    });
    tx.category.findFirst.mockResolvedValue({
      id: categoryId,
      active: true,
      parentId: null,
      parent: null,
    });
    tx.$queryRaw.mockResolvedValue([]);

    await expect(
      service.update(sellerId, productId, { quantity: 1 }),
    ).rejects.toThrow('Stock cannot be set below the quantity already reserved.');
    expect(tx.product.update).not.toHaveBeenCalled();
  });

  it('requires images and a positive price before product review', async () => {
    await expect(
      service.create(sellerId, {
        name: 'Synthetic listing',
        description: 'Synthetic description',
        categoryId,
        price: 0,
        submitForReview: true,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
