import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    passwordHash: string;
    status: UserStatus;
    emailVerified: boolean;
    addresses: {
      id: string;
      line1: string;
      line2: string | null;
      landmark: string | null;
      city: string;
      state: string;
      postalCode: string;
    }[];
    roles: { role: { name: string } }[];
    adminProfile: { role: string } | null;
    sellerProfile: null;
  };
  const prisma = {
    user: { findUnique: jest.fn() },
    refreshToken: { create: jest.fn() },
    $transaction: jest.fn(),
  };
  const refreshTransaction = {
    refreshToken: {
      updateMany: jest.fn(),
      create: jest.fn(),
    },
  };
  const jwt = {
    signAsync: jest.fn(async (payload: { type: string }) =>
      payload.type === 'access' ? 'access-token' : 'refresh-token',
    ),
    verifyAsync: jest.fn(),
  };
  const config = {
    getOrThrow: jest.fn((key: string) =>
      key === 'JWT_ACCESS_SECRET'
        ? 'access-secret-with-at-least-thirty-two-characters'
        : 'refresh-secret-with-at-least-thirty-two-characters',
    ),
    get: jest.fn((key: string, fallback: string) => fallback),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    user = {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Alex Customer',
      email: 'alex@example.com',
      phone: '+14155550123',
      passwordHash: await argon2.hash('StrongPassword123'),
      status: UserStatus.ACTIVE,
      emailVerified: true,
      addresses: [],
      roles: [{ role: { name: 'CUSTOMER' } }],
      adminProfile: null,
      sellerProfile: null,
    };
    prisma.user.findUnique.mockResolvedValue(user);
    prisma.refreshToken.create.mockResolvedValue({});
    refreshTransaction.refreshToken.updateMany.mockResolvedValue({ count: 1 });
    refreshTransaction.refreshToken.create.mockResolvedValue({});
    prisma.$transaction.mockImplementation(
      (callback: (tx: typeof refreshTransaction) => unknown) =>
        callback(refreshTransaction),
    );
    service = new AuthService(
      prisma as unknown as PrismaService,
      jwt as unknown as JwtService,
      config as unknown as ConfigService,
    );
  });

  it('authenticates a matching role and returns non-sensitive user data and tokens', async () => {
    const result = await service.login({
      email: ' ALEX@EXAMPLE.COM ',
      password: 'StrongPassword123',
      role: 'customer',
    });

    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
    expect(result.user).toMatchObject({
      id: user.id,
      email: 'alex@example.com',
      role: 'customer',
      phoneNumber: '+14155550123',
    });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1);
  });

  it('rejects credentials that do not match the requested account role', async () => {
    await expect(
      service.login({
        email: user.email,
        password: 'StrongPassword123',
        role: 'seller',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('rejects an incorrect password with the generic login error', async () => {
    await expect(
      service.login({
        email: user.email,
        password: 'wrong-password',
        role: 'customer',
      }),
    ).rejects.toThrow('Email or password is incorrect.');
  });

  it('rejects login for an inactive customer account', async () => {
    user.status = UserStatus.INACTIVE;

    await expect(
      service.login({
        email: user.email,
        password: 'StrongPassword123',
        role: 'customer',
      }),
    ).rejects.toThrow('Email or password is incorrect.');
    expect(prisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('rejects refresh-token use for an inactive customer account', async () => {
    user.status = UserStatus.INACTIVE;
    jwt.verifyAsync.mockResolvedValue({
      sub: user.id,
      role: 'customer',
      type: 'refresh',
      jti: 'refresh-token-id',
    });

    await expect(service.refresh('revoked-refresh-token')).rejects.toThrow(
      'Your session is no longer valid.',
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('continues rotating refresh tokens for active customer accounts', async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: user.id,
      role: 'customer',
      type: 'refresh',
      jti: 'refresh-token-id',
    });

    await expect(service.refresh('active-refresh-token')).resolves.toMatchObject({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: { id: user.id, role: 'customer' },
    });
    expect(refreshTransaction.refreshToken.updateMany).toHaveBeenCalled();
    expect(refreshTransaction.refreshToken.create).toHaveBeenCalled();
  });

  it.each([
    ['SUPER_ADMIN', 'super_admin'],
    ['OPERATIONS_ADMIN', 'operations_admin'],
  ])('authenticates an Admin account with the %s profile role', async (profileRole, expectedRole) => {
    user.roles = [{ role: { name: 'ADMIN' } }];
    user.adminProfile = { role: profileRole };

    const result = await service.login({
      email: user.email,
      password: 'StrongPassword123',
      role: 'admin',
    });

    expect(result.user).toMatchObject({ role: 'admin', adminRole: expectedRole });
    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
  });
});
