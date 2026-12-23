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
    emailVerificationChallenge: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const refreshTransaction = {
    user: { update: jest.fn() },
    refreshToken: {
      updateMany: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    emailVerificationChallenge: { delete: jest.fn() },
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
    get: jest.fn((key: string, fallback: string) =>
      key === 'NODE_ENV' ? 'development' : fallback,
    ),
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
    prisma.emailVerificationChallenge.findUnique.mockResolvedValue(null);
    prisma.emailVerificationChallenge.upsert.mockResolvedValue({});
    refreshTransaction.refreshToken.updateMany.mockResolvedValue({ count: 1 });
    refreshTransaction.refreshToken.create.mockResolvedValue({});
    refreshTransaction.user.update.mockResolvedValue({});
    refreshTransaction.refreshToken.deleteMany.mockResolvedValue({ count: 1 });
    refreshTransaction.emailVerificationChallenge.delete.mockResolvedValue({});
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

  it('rejects registration passwords that do not match before persisting', async () => {
    await expect(service.register({
      policyAccepted: true,
      name: 'Alex Customer',
      email: 'alex@example.com',
      password: 'StrongPassword123!',
      confirmPassword: 'DifferentPassword123!',
      role: 'customer',
      phoneNumber: '+14155550123',
    })).rejects.toThrow('Passwords do not match.');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects weak registration passwords before persisting', async () => {
    await expect(service.register({
      policyAccepted: true,
      name: 'Alex Customer',
      email: 'alex@example.com',
      password: 'weak',
      confirmPassword: 'weak',
      role: 'customer',
      phoneNumber: '+14155550123',
    })).rejects.toThrow('Please choose a stronger password.');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('requires an actual PNG signature capture before seller registration', async () => {
    await expect(service.register({
      name: 'Alex Seller',
      email: 'seller@example.com',
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
      role: 'seller',
      policyAccepted: true,
      phoneNumber: '+14155550123',
      businessName: 'Alex Foods',
      sellerType: 'food',
      selectedProductTypes: ['food'],
      selectedSubcategories: { food: ['Grocery and staples'] },
      sellerChecklistAcknowledged: true,
      sellerDeclarationAccepted: true,
      sellerAuthorised: true,
      eSignConsent: true,
      agreementAcceptance: {
        version: 'demo-v1',
        acceptedAt: new Date().toISOString(),
      },
      signatureReference: 'DM-TEST',
      signatureData: 'data:image/png;base64,aGVsbG8=',
    })).rejects.toThrow('A PNG signature capture is required before registering.');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('returns a six-digit demo code only in development and stores its hashed challenge', async () => {
    const result = await service.requestEmailVerification('Seller@Example.com');

    expect(result).toMatchObject({ email: 'seller@example.com', delivery: 'mock' });
    expect(result.testCode).toMatch(/^\d{6}$/);
    expect(Date.parse(result.expiresAt) - Date.now()).toBeGreaterThan(4 * 60 * 1000);
    expect(prisma.emailVerificationChallenge.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { email: 'seller@example.com' },
      create: expect.objectContaining({ codeHash: expect.any(String), verifiedAt: null }),
    }));
  });

  it('does not return the OTP in production responses', async () => {
    const productionConfig = {
      getOrThrow: config.getOrThrow,
      get: jest.fn((key: string, fallback: string) => ({
        NODE_ENV: 'production',
        RESEND_API_KEY: 'resend-test-key',
        EMAIL_FROM: 'DailyMrt <noreply@example.com>',
      } as Record<string, string>)[key] ?? fallback),
    };
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true } as Response);
    const productionService = new AuthService(
      prisma as unknown as PrismaService,
      jwt as unknown as JwtService,
      productionConfig as unknown as ConfigService,
    );

    try {
      const result = await productionService.requestEmailVerification('seller@example.com');
      expect(result.delivery).toBe('email');
      expect(result).not.toHaveProperty('testCode');
    } finally {
      fetchSpy.mockRestore();
    }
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

  it('explains that an unverified account must verify email before signing in', async () => {
    user.emailVerified = false;
    await expect(service.login({
      email: user.email,
      password: 'StrongPassword123',
      role: 'customer',
    })).rejects.toThrow('Verify your email address before signing in.');
    expect(prisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('requires Terms and Privacy Policy acceptance before registration', async () => {
    await expect(service.register({
      name: 'Alex Customer',
      email: 'alex@example.com',
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
      role: 'customer',
      phoneNumber: '+14155550123',
      policyAccepted: false,
    })).rejects.toThrow('Accept the Terms and Conditions and Privacy Policy');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('resets a password only after verified email and revokes sessions', async () => {
    prisma.emailVerificationChallenge.findUnique.mockResolvedValue({
      verifiedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(service.resetPassword({
      email: user.email,
      password: 'NewStrongPassword123!',
      confirmPassword: 'NewStrongPassword123!',
    })).resolves.toMatchObject({ message: 'Your password has been reset. You can now sign in.' });

    const updatedUser = refreshTransaction.user.update.mock.calls[0][0];
    expect(await argon2.verify(updatedUser.data.passwordHash, 'NewStrongPassword123!')).toBe(true);
    expect(refreshTransaction.refreshToken.deleteMany).toHaveBeenCalledWith({
      where: { userId: user.id },
    });
    expect(refreshTransaction.emailVerificationChallenge.delete).toHaveBeenCalledWith({
      where: { email: user.email },
    });
  });

  it('rejects a password reset without a current verified email challenge', async () => {
    await expect(service.resetPassword({
      email: user.email,
      password: 'NewStrongPassword123!',
      confirmPassword: 'NewStrongPassword123!',
    })).rejects.toThrow('Verify your email address with a current code');
    expect(prisma.$transaction).not.toHaveBeenCalled();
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
