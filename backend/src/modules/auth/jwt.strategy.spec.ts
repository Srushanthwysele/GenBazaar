import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const prisma = {
    user: { findUnique: jest.fn() },
  };
  const config = {
    getOrThrow: jest.fn(
      () => 'access-secret-with-at-least-thirty-two-characters',
    ),
  };
  let strategy: JwtStrategy;

  beforeEach(() => {
    jest.clearAllMocks();
    strategy = new JwtStrategy(
      config as unknown as ConfigService,
      prisma as unknown as PrismaService,
    );
  });

  it('rejects access tokens for inactive accounts', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Customer',
      email: 'customer@example.com',
      status: 'INACTIVE',
      emailVerified: true,
      roles: [{ role: { name: 'CUSTOMER' } }],
      addresses: [],
      adminProfile: null,
      sellerProfile: null,
    });

    await expect(
      strategy.validate({
        sub: '00000000-0000-4000-8000-000000000001',
        role: 'customer',
        type: 'access',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
