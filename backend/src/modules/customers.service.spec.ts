import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service';
import { CustomersService } from './customers.service';
import { EliteAccessService } from './elite-access.service';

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
    customerProfile: { id: '00000000-0000-4000-8000-000000000003' },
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
      updateMany: jest.fn(),
    },
    emailVerificationChallenge: {
      findUnique: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    address: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    cart: { deleteMany: jest.fn() },
    notification: { deleteMany: jest.fn() },
    virtualTryOnRequest: { deleteMany: jest.fn() },
    review: { updateMany: jest.fn() },
    complaint: { updateMany: jest.fn() },
    userRole: { deleteMany: jest.fn() },
    order: { deleteMany: jest.fn() },
    payment: { deleteMany: jest.fn() },
    refund: { deleteMany: jest.fn() },
    auditLog: { deleteMany: jest.fn() },
    refreshToken: {
      updateMany: jest.fn(),
    },
    customerProfile: {
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
    wishlistEntry: {
      findMany: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    product: { findFirst: jest.fn() },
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
    prisma.user.updateMany.mockResolvedValue({ count: 1 });
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 2 });
    prisma.address.findMany.mockResolvedValue([
      {
        id: '00000000-0000-4000-8000-000000000004',
        orders: [],
      },
      {
        id: '00000000-0000-4000-8000-000000000005',
        orders: [{ id: '00000000-0000-4000-8000-000000000006' }],
      },
    ]);
    prisma.customerProfile.findUnique.mockResolvedValue({
      id: customer.customerProfile.id,
    });
    prisma.wishlistEntry.findMany.mockResolvedValue([]);
    prisma.wishlistEntry.deleteMany.mockResolvedValue({ count: 0 });
    service = new CustomersService(
      prisma as unknown as PrismaService,
      {
        canAccess: jest.fn().mockResolvedValue(true),
        assertProductAccess: jest.fn().mockResolvedValue(undefined),
      } as unknown as EliteAccessService,
    );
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

  it('deactivates the authenticated customer and revokes refresh tokens atomically', async () => {
    await expect(
      service.deactivateAccount(customer.id, {
        currentPassword: 'OldPassword123!',
      }),
    ).resolves.toEqual({ message: 'Your account has been deactivated.' });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: {
        id: customer.id,
        status: UserStatus.ACTIVE,
        roles: { some: { role: { name: 'CUSTOMER' } } },
      },
      data: { status: UserStatus.INACTIVE },
    });
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: customer.id, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.customerProfile.delete).not.toHaveBeenCalled();
    expect(prisma.order.deleteMany).not.toHaveBeenCalled();
  });

  it('rejects deactivation when the current password is incorrect', async () => {
    await expect(
      service.deactivateAccount(customer.id, {
        currentPassword: 'WrongPassword123!',
      }),
    ).rejects.toThrow('The current password you entered is incorrect.');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects an already inactive customer without changing records', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      ...customer,
      status: UserStatus.INACTIVE,
    });

    await expect(
      service.deactivateAccount(customer.id, {
        currentPassword: 'OldPassword123!',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('does not revoke tokens if the account becomes inactive before the transaction', async () => {
    prisma.user.updateMany.mockResolvedValueOnce({ count: 0 });

    await expect(
      service.deactivateAccount(customer.id, {
        currentPassword: 'OldPassword123!',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('does not report successful deactivation when the transaction fails', async () => {
    prisma.$transaction.mockRejectedValueOnce(new Error('database unavailable'));

    await expect(
      service.deactivateAccount(customer.id, {
        currentPassword: 'OldPassword123!',
      }),
    ).rejects.toThrow('database unavailable');
  });

  it('anonymizes the customer and preserves required transaction history', async () => {
    await expect(
      service.deleteAccount(customer.id, {
        currentPassword: 'OldPassword123!',
        confirmation: 'DELETE',
      }),
    ).resolves.toEqual({
      message:
        'Your account has been permanently deleted. Order, payment, refund, and audit records are retained.',
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.user.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: customer.id,
          email: customer.email,
          status: UserStatus.ACTIVE,
        }),
        data: expect.objectContaining({
          name: 'Deleted customer',
          email: expect.stringMatching(/^deleted\+.+@deleted\.invalid$/),
          emailVerified: false,
          phone: null,
          dateOfBirth: null,
          passwordHash: expect.any(String),
          status: UserStatus.INACTIVE,
        }),
      }),
    );
    const replacementHash =
      prisma.user.updateMany.mock.calls[0][0].data.passwordHash;
    await expect(
      argon2.verify(replacementHash, 'OldPassword123!'),
    ).resolves.toBe(false);
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: customer.id, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.userRole.deleteMany).toHaveBeenCalledWith({
      where: { userId: customer.id, role: { name: 'CUSTOMER' } },
    });
    expect(prisma.emailVerificationChallenge.deleteMany).toHaveBeenCalledWith({
      where: { email: customer.email },
    });
    expect(prisma.cart.deleteMany).toHaveBeenCalledWith({
      where: { customerId: customer.customerProfile.id },
    });
    expect(prisma.notification.deleteMany).toHaveBeenCalledWith({
      where: { userId: customer.id },
    });
    expect(prisma.virtualTryOnRequest.deleteMany).toHaveBeenCalledWith({
      where: { customerId: customer.id },
    });
    expect(prisma.review.updateMany).toHaveBeenCalledWith({
      where: { customerId: customer.id },
      data: { text: null },
    });
    expect(prisma.complaint.updateMany).toHaveBeenCalledWith({
      where: { customerId: customer.id },
      data: {
        subject: 'Customer details redacted',
        message: 'Complaint details redacted following account deletion.',
        resolution: null,
      },
    });
    expect(prisma.address.deleteMany).toHaveBeenCalledWith({
      where: {
        userId: customer.id,
        id: { in: ['00000000-0000-4000-8000-000000000004'] },
      },
    });
    expect(prisma.address.update).not.toHaveBeenCalled();
    expect(prisma.order.deleteMany).not.toHaveBeenCalled();
    expect(prisma.payment.deleteMany).not.toHaveBeenCalled();
    expect(prisma.refund.deleteMany).not.toHaveBeenCalled();
    expect(prisma.auditLog.deleteMany).not.toHaveBeenCalled();
    expect(prisma.customerProfile.delete).not.toHaveBeenCalled();
  });

  it('requires exact deletion confirmation before checking the account', async () => {
    await expect(
      service.deleteAccount(customer.id, {
        currentPassword: 'OldPassword123!',
        confirmation: '',
      }),
    ).rejects.toThrow('Type DELETE to confirm permanent account deletion.');
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects deletion with an incorrect current password', async () => {
    await expect(
      service.deleteAccount(customer.id, {
        currentPassword: 'WrongPassword123!',
        confirmation: 'DELETE',
      }),
    ).rejects.toThrow('The current password you entered is incorrect.');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects repeated deletion of an inactive account', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      ...customer,
      status: UserStatus.INACTIVE,
    });
    await expect(
      service.deleteAccount(customer.id, {
        currentPassword: 'OldPassword123!',
        confirmation: 'DELETE',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('does not anonymize accounts that also have another role', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      ...customer,
      roles: [
        { role: { name: 'CUSTOMER' } },
        { role: { name: 'SELLER' } },
      ],
    });
    await expect(
      service.deleteAccount(customer.id, {
        currentPassword: 'OldPassword123!',
        confirmation: 'DELETE',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('does not report success when the anonymization transaction fails', async () => {
    prisma.$transaction.mockRejectedValueOnce(new Error('database unavailable'));
    await expect(
      service.deleteAccount(customer.id, {
        currentPassword: 'OldPassword123!',
        confirmation: 'DELETE',
      }),
    ).rejects.toThrow('database unavailable');
  });

  it('adds and retrieves a wishlist product', async () => {
    const product = {
      id: '00000000-0000-4000-8000-000000000010',
      name: 'Synthetic product',
      description: 'Synthetic description',
      price: new Prisma.Decimal('100.00'),
      status: 'APPROVED',
      images: [
        {
          id: '00000000-0000-4000-8000-000000000011',
          url: '/synthetic.jpg',
          altText: 'Synthetic',
          sortOrder: 0,
        },
      ],
      inventory: { quantity: 5, reserved: 0 },
      business: {
        name: 'Synthetic Seller',
        slug: 'synthetic-seller',
        status: 'ACTIVE',
        seller: {
          verificationStatus: 'APPROVED',
          user: { status: 'ACTIVE' },
        },
      },
      category: {
        name: 'Synthetic Category',
        slug: 'synthetic-category',
        active: true,
      },
    };
    prisma.product.findFirst.mockResolvedValue(product);
    prisma.wishlistEntry.create.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000012',
      createdAt: new Date('2026-12-18T00:00:00Z'),
      product,
    });
    await expect(
      service.addWishlistItem(customer.id, product.id),
    ).resolves.toMatchObject({ productId: product.id, name: product.name });
    prisma.wishlistEntry.findMany.mockResolvedValue([
      {
        id: '00000000-0000-4000-8000-000000000012',
        createdAt: new Date('2026-12-18T00:00:00Z'),
        product,
      },
    ]);
    await expect(service.getWishlist(customer.id)).resolves.toHaveLength(1);
  });

  it('prevents duplicate wishlist products', async () => {
    const productId = '00000000-0000-4000-8000-000000000010';
    prisma.product.findFirst.mockResolvedValue({ id: productId });
    prisma.wishlistEntry.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    await expect(
      service.addWishlistItem(customer.id, productId),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('reports inactive wishlist products as unavailable even when inventory remains', async () => {
    const product = {
      id: '00000000-0000-4000-8000-000000000010',
      name: 'Synthetic product',
      description: null,
      price: new Prisma.Decimal('100.00'),
      status: 'APPROVED',
      images: [],
      inventory: { quantity: 5, reserved: 0 },
      business: {
        name: 'Synthetic Seller',
        slug: 'synthetic-seller',
        status: 'INACTIVE',
        seller: {
          verificationStatus: 'APPROVED',
          user: { status: 'ACTIVE' },
        },
      },
      category: {
        name: 'Synthetic Category',
        slug: 'synthetic-category',
        active: true,
      },
    };
    prisma.wishlistEntry.findMany.mockResolvedValue([
      {
        id: '00000000-0000-4000-8000-000000000012',
        createdAt: new Date('2026-12-18T00:00:00Z'),
        product,
      },
    ]);

    await expect(service.getWishlist(customer.id)).resolves.toMatchObject([
      { availability: 'unavailable', inStock: false, stock: 5 },
    ]);
  });

  it('rejects invalid or unavailable products', async () => {
    prisma.product.findFirst.mockResolvedValue(null);
    await expect(
      service.addWishlistItem(
        customer.id,
        '00000000-0000-4000-8000-000000000010',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('removes only the authenticated customer wishlist ownership', async () => {
    await service.removeWishlistItem(
      customer.id,
      '00000000-0000-4000-8000-000000000010',
    );
    expect(prisma.wishlistEntry.deleteMany).toHaveBeenCalledWith({
      where: {
        customerId: customer.customerProfile.id,
        productId: '00000000-0000-4000-8000-000000000010',
      },
    });
  });

  it('propagates wishlist database errors safely', async () => {
    prisma.wishlistEntry.findMany.mockRejectedValueOnce(
      new Error('database unavailable'),
    );
    await expect(service.getWishlist(customer.id)).rejects.toThrow(
      'database unavailable',
    );
  });
});
