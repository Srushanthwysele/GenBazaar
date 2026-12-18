import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service';
import { CustomersService } from './customers.service';

describe('CustomersService', () => {
  const customer = {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Alex Customer',
    email: 'alex@example.com',
    phone: '+919876543210',
    emailVerified: true,
    status: 'ACTIVE',
    passwordHash: '',
    roles: [{ role: { name: 'CUSTOMER' } }],
    addresses: [
      {
        id: '00000000-0000-4000-8000-000000000002',
        line1: 'Flat 2',
        line2: 'Main Road',
        landmark: 'Park',
        city: 'Hyderabad',
        state: 'Telangana',
        postalCode: '500001',
      },
    ],
  };
  const prisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    emailVerificationChallenge: {
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
    address: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    refreshToken: {
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation(
    (callback: (tx: typeof prisma) => unknown) => callback(prisma),
  );
  let service: CustomersService;

  beforeEach(async () => {
    jest.clearAllMocks();
    customer.passwordHash = await argon2.hash('OldPassword123!');
    prisma.user.findUnique.mockResolvedValue(customer);
    prisma.user.update.mockResolvedValue(customer);
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 2 });
    service = new CustomersService(prisma as unknown as PrismaService);
  });

  it('returns the authenticated customer profile with API address fields', async () => {
    await expect(service.getProfile(customer.id)).resolves.toMatchObject({
      id: customer.id,
      role: 'customer',
      addresses: [
        {
          house: 'Flat 2',
          street: 'Main Road',
          landmark: 'Park',
          pinCode: '500001',
        },
      ],
    });
  });

  it('rejects users without a customer role', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      ...customer,
      roles: [{ role: { name: 'SELLER' } }],
    });
    await expect(service.getProfile(customer.id)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('requires a verified email challenge before changing the email', async () => {
    prisma.emailVerificationChallenge.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.updateProfile(customer.id, { email: 'new@example.com' }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('updates email only after consuming its verified challenge', async () => {
    const updatedUser = { ...customer, email: 'new@example.com' };
    prisma.emailVerificationChallenge.findUnique.mockResolvedValueOnce({
      verifiedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });
    prisma.user.update.mockResolvedValueOnce(updatedUser);
    prisma.emailVerificationChallenge.delete.mockResolvedValueOnce({});

    await expect(
      service.updateProfile(customer.id, { email: 'NEW@example.com' }),
    ).resolves.toMatchObject({ email: 'new@example.com', emailVerified: true });
    expect(prisma.emailVerificationChallenge.delete).toHaveBeenCalledWith({
      where: { email: 'new@example.com' },
    });
  });

  it('does not update an address that belongs to another customer', async () => {
    prisma.address.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.updateAddress(
        customer.id,
        '00000000-0000-4000-8000-000000000003',
        {
          house: 'Flat 3',
          street: 'Main Road',
          city: 'Hyderabad',
          state: 'Telangana',
          pinCode: '500001',
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.address.update).not.toHaveBeenCalled();
  });

  it('creates an address owned by the authenticated customer', async () => {
    prisma.address.create.mockResolvedValueOnce({
      ...customer.addresses[0],
      id: '00000000-0000-4000-8000-000000000003',
      line1: 'Flat 5',
    });

    await expect(
      service.createAddress(customer.id, {
        house: ' Flat 5 ',
        street: ' Main Road ',
        landmark: ' Park ',
        city: 'Hyderabad',
        state: 'Telangana',
        pinCode: '500001',
      }),
    ).resolves.toMatchObject({
      house: 'Flat 5',
      street: 'Main Road',
      landmark: 'Park',
    });
    expect(prisma.address.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: customer.id,
        line1: 'Flat 5',
        line2: 'Main Road',
        landmark: 'Park',
      }),
    });
  });

  it('changes a customer password and revokes refresh sessions', async () => {
    await expect(
      service.changePassword(customer.id, {
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword456!',
        confirmPassword: 'NewPassword456!',
      }),
    ).resolves.toEqual({
      message: 'Your password has been changed successfully.',
    });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: customer.id },
      data: { passwordHash: expect.any(String) },
    });
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: customer.id, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });

    const updateHash = prisma.user.update.mock.calls[0][0].data.passwordHash;
    await expect(
      argon2.verify(updateHash, 'NewPassword456!'),
    ).resolves.toBe(true);
  });

  it('rejects an incorrect current password', async () => {
    await expect(
      service.changePassword(customer.id, {
        currentPassword: 'WrongPassword123!',
        newPassword: 'NewPassword456!',
        confirmPassword: 'NewPassword456!',
      }),
    ).rejects.toThrow('The current password you entered is incorrect.');
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('rejects weak new passwords', async () => {
    await expect(
      service.changePassword(customer.id, {
        currentPassword: 'OldPassword123!',
        newPassword: 'weak',
        confirmPassword: 'weak',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects password confirmation mismatch', async () => {
    await expect(
      service.changePassword(customer.id, {
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword456!',
        confirmPassword: 'DifferentPassword456!',
      }),
    ).rejects.toThrow('New password and confirmation do not match.');
  });

  it('rejects reuse of the current password', async () => {
    await expect(
      service.changePassword(customer.id, {
        currentPassword: 'OldPassword123!',
        newPassword: 'OldPassword123!',
        confirmPassword: 'OldPassword123!',
      }),
    ).rejects.toThrow(
      'The new password must be different from the current password.',
    );
  });

  it('rejects non-customer users', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      ...customer,
      roles: [{ role: { name: 'SELLER' } }],
    });
    await expect(
      service.changePassword(customer.id, {
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword456!',
        confirmPassword: 'NewPassword456!',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('does not report password success when the database update fails', async () => {
    prisma.$transaction.mockRejectedValueOnce(new Error('database unavailable'));
    await expect(
      service.changePassword(customer.id, {
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword456!',
        confirmPassword: 'NewPassword456!',
      }),
    ).rejects.toThrow('database unavailable');
  });
});
