import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { CheckoutService } from './checkout.service';
import { ShoppingGroupsService } from './shopping-groups.service';

describe('ShoppingGroupsService', () => {
  const tiers = {
    findMany: jest.fn(),
  };
  const prisma = {
    groupDiscountTier: tiers,
    $transaction: jest.fn(),
  };
  const service = new ShoppingGroupsService(
    prisma as unknown as PrismaService,
    {} as CheckoutService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('requires a delivery area before creating a public circle', async () => {
    await expect(
      service.createGroup('customer-id', {
        name: 'Neighbourhood groceries',
        type: 'NEIGHBOURHOOD',
        isPublic: true,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('does not expose discount configuration to customer accounts', async () => {
    await expect(
      service.getDiscountTiers({ role: 'customer' }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(tiers.findMany).not.toHaveBeenCalled();
  });

  it('returns configured discount tiers to authorized operations admins', async () => {
    tiers.findMany.mockResolvedValue([
      {
        id: 'tier-id',
        minimumAmount: new Prisma.Decimal(1000),
        discountPercent: new Prisma.Decimal(2),
        active: true,
      },
    ]);

    await expect(
      service.getDiscountTiers({
        role: 'admin',
        adminRole: 'operations_admin',
      }),
    ).resolves.toEqual([
      {
        id: 'tier-id',
        minimumAmount: 1000,
        discountPercent: 2,
        active: true,
      },
    ]);
  });
});
