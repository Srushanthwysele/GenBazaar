import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EliteMembershipStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

export type EliteAccessMode = 'OPEN' | 'RESTRICTED';

export function getEliteAccessMode(): EliteAccessMode {
  const configuredMode = process.env.DAILYMRT_ELITE_ACCESS_MODE?.toUpperCase();
  if (!configuredMode) return 'OPEN';
  if (configuredMode === 'OPEN' || configuredMode === 'RESTRICTED') {
    return configuredMode;
  }
  throw new Error('DAILYMRT_ELITE_ACCESS_MODE must be OPEN or RESTRICTED.');
}

export function isLuxuryProductMetadata(
  metadata: Prisma.JsonValue | null,
): boolean {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return false;
  }
  return metadata.collectionTier === 'LUXURY';
}

@Injectable()
export class EliteAccessService {
  constructor(private readonly prisma: PrismaService) {}

  getPolicy() {
    return { accessMode: getEliteAccessMode() };
  }

  async canAccess(
    userId?: string,
    client: PrismaService | Prisma.TransactionClient = this.prisma,
  ): Promise<boolean> {
    if (getEliteAccessMode() === 'OPEN') return true;
    if (!userId) return false;
    const profile = await client.customerProfile.findUnique({
      where: { userId },
      select: { eliteMembershipStatus: true },
    });
    return profile?.eliteMembershipStatus === EliteMembershipStatus.ACTIVE;
  }

  async assertProductAccess(
    userId: string,
    metadata: Prisma.JsonValue | null,
    client: PrismaService | Prisma.TransactionClient = this.prisma,
  ): Promise<void> {
    if (
      isLuxuryProductMetadata(metadata) &&
      !(await this.canAccess(userId, client))
    ) {
      throw new ForbiddenException(
        'Active DailyMrt Elite access is required for this product.',
      );
    }
  }

  async assertPublicProductAccess(
    userId: string | undefined,
    metadata: Prisma.JsonValue | null,
  ): Promise<void> {
    if (
      isLuxuryProductMetadata(metadata) &&
      !(await this.canAccess(userId))
    ) {
      throw new NotFoundException('Product not found.');
    }
  }
}
