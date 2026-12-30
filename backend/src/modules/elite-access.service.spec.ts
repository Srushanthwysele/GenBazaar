import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { EliteMembershipStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  EliteAccessService,
  getEliteAccessMode,
} from './elite-access.service';

describe('EliteAccessService', () => {
  const originalMode = process.env.DAILYMRT_ELITE_ACCESS_MODE;
  const prisma = {
    customerProfile: { findUnique: jest.fn() },
  };
  const service = new EliteAccessService(prisma as unknown as PrismaService);
  const luxuryMetadata: Prisma.JsonObject = { collectionTier: 'LUXURY' };

  afterEach(() => {
    if (originalMode === undefined) {
      delete process.env.DAILYMRT_ELITE_ACCESS_MODE;
    } else {
      process.env.DAILYMRT_ELITE_ACCESS_MODE = originalMode;
    }
    jest.clearAllMocks();
  });

  it('defaults to open access and validates the configured policy', () => {
    delete process.env.DAILYMRT_ELITE_ACCESS_MODE;
    expect(getEliteAccessMode()).toBe('OPEN');
    process.env.DAILYMRT_ELITE_ACCESS_MODE = 'restricted';
    expect(getEliteAccessMode()).toBe('RESTRICTED');
    process.env.DAILYMRT_ELITE_ACCESS_MODE = 'invalid';
    expect(() => getEliteAccessMode()).toThrow(
      'DAILYMRT_ELITE_ACCESS_MODE must be OPEN or RESTRICTED.',
    );
  });

  it('requires active membership only for Luxury products in restricted mode', async () => {
    process.env.DAILYMRT_ELITE_ACCESS_MODE = 'RESTRICTED';
    prisma.customerProfile.findUnique.mockResolvedValue({
      eliteMembershipStatus: EliteMembershipStatus.PENDING_APPROVAL,
    });

    await expect(
      service.assertProductAccess('customer-id', luxuryMetadata),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.assertPublicProductAccess('customer-id', luxuryMetadata),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.assertProductAccess('customer-id', { collectionTier: 'PREMIUM' }),
    ).resolves.toBeUndefined();
  });

  it('allows active members to access Luxury products', async () => {
    process.env.DAILYMRT_ELITE_ACCESS_MODE = 'RESTRICTED';
    prisma.customerProfile.findUnique.mockResolvedValue({
      eliteMembershipStatus: EliteMembershipStatus.ACTIVE,
    });

    await expect(
      service.assertProductAccess('customer-id', luxuryMetadata),
    ).resolves.toBeUndefined();
  });
});
