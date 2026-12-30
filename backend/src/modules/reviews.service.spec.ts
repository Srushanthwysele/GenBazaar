import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { ReviewsService } from './reviews.service';
import { EliteAccessService } from './elite-access.service';

describe('ReviewsService', () => {
  let service: ReviewsService;
  let prisma: {
    customerProfile: { findUnique: jest.Mock };
    orderItem: { findMany: jest.Mock; findFirst: jest.Mock };
    product: { findFirst: jest.Mock };
    review: { findMany: jest.Mock; findFirst: jest.Mock; create: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      customerProfile: { findUnique: jest.fn() },
      orderItem: { findMany: jest.fn(), findFirst: jest.fn() },
      product: { findFirst: jest.fn() },
      review: { findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn() },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: EliteAccessService,
          useValue: {
            assertPublicProductAccess: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();
    service = module.get(ReviewsService);
  });

  it('only lists reviews attached to delivered, paid order items', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 'product-id' });
    prisma.review.findMany.mockResolvedValue([
      { id: 'review-id', rating: 4, text: 'Good', photoKeys: [], createdAt: new Date('2026-01-01T00:00:00Z') },
    ]);

    const result = await service.findByProduct('product-id');

    expect(result.averageRating).toBe(4);
    expect(result.ratingCount).toBe(1);
    expect(prisma.review.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        orderItem: expect.objectContaining({
          is: expect.objectContaining({
            order: expect.objectContaining({
              is: expect.objectContaining({ status: 'DELIVERED', paymentStatus: 'PAID' }),
            }),
          }),
        }),
      }),
    }));
  });

  it('rejects review submission when the customer has no eligible purchase', async () => {
    prisma.product.findFirst.mockResolvedValue({ sellerMetadata: {} });
    prisma.customerProfile.findUnique.mockResolvedValue({ id: 'customer-profile' });
    prisma.orderItem.findFirst.mockResolvedValue(null);

    await expect(service.create('user-id', 'product-id', {
      orderItemId: 'order-item-id',
      rating: 5,
      text: 'Excellent product',
    })).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.review.create).not.toHaveBeenCalled();
  });
});
