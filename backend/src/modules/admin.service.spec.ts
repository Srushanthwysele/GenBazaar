import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ProductStatus, UserStatus, VerificationStatus } from '@prisma/client';
import type { AuthUser } from './auth/auth-user.interface';
import { AdminController } from './admin.module';
import { VerificationService } from './verification.service';
import { AdminService } from './admin.service';
import { PrismaService } from '../database/prisma.service';

describe('AdminService', () => {
  const actor: AuthUser = {
    id: '00000000-0000-4000-8000-000000000010',
    name: 'Verification Admin',
    email: 'admin@example.test',
    role: 'admin',
    adminRole: 'verification_admin',
    status: 'active',
  };
  const transaction = {
    product: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
    },
    user: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    sellerProfile: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    business: { updateMany: jest.fn() },
    businessDocument: { updateMany: jest.fn() },
    refreshToken: {
      updateMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
  };
  const prismaMock = {
    user: { findMany: jest.fn() },
    sellerProfile: { findMany: jest.fn() },
    product: { findMany: jest.fn() },
    auditLog: { findMany: jest.fn() },
    $transaction: jest.fn(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    ),
  };
  let service: AdminService;

  beforeEach(() => {
    jest.clearAllMocks();
    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    );
    service = new AdminService(prismaMock as unknown as PrismaService);
  });

  it('lists live customer accounts without returning sensitive fields', async () => {
    prismaMock.user.findMany.mockResolvedValue([
      {
        id: '00000000-0000-4000-8000-000000000001',
        name: 'Customer One',
        email: 'customer@example.test',
        phone: '+919876543210',
        status: UserStatus.ACTIVE,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        customerProfile: { _count: { orders: 2 } },
      },
    ]);
    prismaMock.auditLog.findMany.mockResolvedValue([]);

    await expect(service.listCustomers()).resolves.toMatchObject([
      {
        name: 'Customer One',
        email: 'customer@example.test',
        mobile: '+919876543210',
        status: 'active',
        orders: 2,
      },
    ]);
    expect(prismaMock.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.not.objectContaining({ passwordHash: true }),
      }),
    );
  });

  it('explains why an approved product is excluded from the customer catalogue', async () => {
    prismaMock.product.findMany.mockImplementation(() =>
      Promise.resolve([{
        id: '00000000-0000-4000-8000-000000000020',
        name: 'Slippers',
        price: 250,
        status: ProductStatus.APPROVED,
        business: {
          name: 'Sample Store',
          status: 'DRAFT',
          seller: {
            userId: '00000000-0000-4000-8000-000000000002',
            verificationStatus: VerificationStatus.APPROVED,
            user: { status: UserStatus.ACTIVE },
          },
        },
        category: { name: 'Footwear', active: true, parent: null },
        updatedAt: new Date('2026-12-01T00:00:00.000Z'),
      }]),
    );

    await expect(service.listProducts()).resolves.toMatchObject([
      {
        id: '00000000-0000-4000-8000-000000000020',
        status: 'approved',
        updatedAt: '2026-12-01T00:00:00.000Z',
        sellerId: '00000000-0000-4000-8000-000000000002',
        businessStatus: 'draft',
        sellerVerificationStatus: 'approved',
        sellerAccountStatus: 'active',
        catalogueEligible: false,
        publicationBlockers: ['Business status is DRAFT.'],
      },
    ]);
  });

  it('revokes customer refresh tokens and audits suspension', async () => {
    transaction.user.findFirst.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000001',
    });

    await service.updateCustomerStatus(
      '00000000-0000-4000-8000-000000000001',
      { status: 'suspended', reason: 'Fake orders' },
      actor,
    );

    expect(transaction.user.update).toHaveBeenCalledWith({
      where: { id: '00000000-0000-4000-8000-000000000001' },
      data: { status: UserStatus.SUSPENDED },
    });
    expect(transaction.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: '00000000-0000-4000-8000-000000000001',
          revokedAt: null,
        },
      }),
    );
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'Customer suspended',
          actorId: actor.id,
        }),
      }),
    );
  });

  it('requires a reason and a current pending-product version for rejection', async () => {
    const updatedAt = new Date('2026-12-01T00:00:00.000Z');
    const productId = '00000000-0000-4000-8000-000000000020';

    await expect(
      service.updateProductStatus(
        productId,
        'rejected',
        actor,
        '   ',
        updatedAt.toISOString(),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();

    transaction.product.findUnique.mockResolvedValue({
      id: productId,
      status: ProductStatus.PENDING,
      updatedAt,
      sellerMetadata: { brand: 'Synthetic brand' },
    });
    transaction.product.updateMany.mockResolvedValue({ count: 1 });

    await service.updateProductStatus(
      productId,
      'rejected',
      actor,
      '  Add a clearer product photo.  ',
      updatedAt.toISOString(),
    );

    expect(transaction.product.updateMany).toHaveBeenCalledWith({
      where: { id: productId, status: ProductStatus.PENDING, updatedAt },
      data: {
        status: ProductStatus.REJECTED,
        sellerMetadata: {
          brand: 'Synthetic brand',
          adminReviewReason: 'Add a clearer product photo.',
        },
      },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'Product rejected',
          details: JSON.stringify({
            status: 'rejected',
            reason: 'Add a clearer product photo.',
          }),
        }),
      }),
    );
  });

  it('does not approve an archived product or a stale review snapshot', async () => {
    const productId = '00000000-0000-4000-8000-000000000020';
    const updatedAt = new Date('2026-12-01T00:00:00.000Z');
    transaction.product.findUnique.mockResolvedValue({
      id: productId,
      status: ProductStatus.ARCHIVED,
      updatedAt,
      sellerMetadata: null,
    });

    await expect(
      service.updateProductStatus(
        productId,
        'approved',
        actor,
        undefined,
        updatedAt.toISOString(),
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(transaction.product.updateMany).not.toHaveBeenCalled();

    transaction.product.findUnique.mockResolvedValue({
      id: productId,
      status: ProductStatus.PENDING,
      updatedAt: new Date(updatedAt.getTime() + 1),
      sellerMetadata: null,
    });

    await expect(
      service.updateProductStatus(
        productId,
        'approved',
        actor,
        undefined,
        updatedAt.toISOString(),
      ),
    ).rejects.toThrow('This product changed after you opened it.');
    expect(transaction.product.updateMany).not.toHaveBeenCalled();
  });

  it('clears the previous rejection reason when approving a resubmitted product', async () => {
    const productId = '00000000-0000-4000-8000-000000000020';
    const updatedAt = new Date('2026-12-01T00:00:00.000Z');
    transaction.product.findUnique.mockResolvedValue({
      id: productId,
      status: ProductStatus.PENDING,
      updatedAt,
      sellerMetadata: {
        brand: 'Synthetic brand',
        adminReviewReason: 'Previous correction',
      },
    });
    transaction.product.updateMany.mockResolvedValue({ count: 1 });

    await service.updateProductStatus(
      productId,
      'approved',
      actor,
      undefined,
      updatedAt.toISOString(),
    );

    expect(transaction.product.updateMany).toHaveBeenCalledWith({
      where: { id: productId, status: ProductStatus.PENDING, updatedAt },
      data: {
        status: ProductStatus.APPROVED,
        sellerMetadata: { brand: 'Synthetic brand' },
      },
    });
  });

  it('restricts product moderation to Super Admin and Operations Admin', () => {
    const controller = new AdminController(
      {} as AdminService,
      {} as VerificationService,
    );

    expect(() =>
      controller.updateProductStatus(
        actor,
        '00000000-0000-4000-8000-000000000020',
        {
          status: 'approved',
          expectedUpdatedAt: '2026-12-01T00:00:00.000Z',
        },
      ),
    ).toThrow(ForbiddenException);
  });

  it('requires notes for an Other customer suspension reason', async () => {
    await expect(
      service.updateCustomerStatus(
        '00000000-0000-4000-8000-000000000001',
        { status: 'suspended', reason: 'Other' },
        actor,
      ),
    ).rejects.toThrow('Add notes when the reason is Other.');
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('returns not found when the customer id is not a customer account', async () => {
    transaction.user.findFirst.mockResolvedValue(null);

    await expect(
      service.updateCustomerStatus(
        '00000000-0000-4000-8000-000000000001',
        { status: 'active' },
        actor,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('lists persisted seller profile data from Prisma', async () => {
    prismaMock.sellerProfile.findMany.mockResolvedValue([
      {
        userId: '00000000-0000-4000-8000-000000000002',
        sellerType: 'individual',
        selectedProductTypes: ['general'],
        verificationStatus: VerificationStatus.PENDING,
        statusReason: null,
        createdAt: new Date('2026-12-02T00:00:00.000Z'),
        updatedAt: new Date('2026-12-02T00:00:00.000Z'),
        user: {
          id: '00000000-0000-4000-8000-000000000002',
          name: 'Seller One',
          email: 'seller@example.test',
          phone: '+919876543211',
          status: UserStatus.ACTIVE,
          createdAt: new Date('2026-12-02T00:00:00.000Z'),
        },
        businesses: [
          {
            id: '00000000-0000-4000-8000-000000000003',
            name: 'Sample Store',
            description: null,
            createdAt: new Date('2026-12-02T00:00:00.000Z'),
            _count: { products: 0 },
          },
        ],
        sellerOrders: [],
      },
    ]);
    prismaMock.auditLog.findMany.mockResolvedValue([]);

    await expect(service.listSellers()).resolves.toMatchObject([
      {
        id: '00000000-0000-4000-8000-000000000002',
        name: 'Seller One',
        businessName: 'Sample Store',
        status: 'pending',
        selectedProductTypes: ['general'],
        documents: [],
      },
    ]);
  });

  it('requires document verification for seller approval and does not activate a business', async () => {
    transaction.sellerProfile.findFirst.mockResolvedValue({
      userId: '00000000-0000-4000-8000-000000000002',
      sellerType: 'individual',
      selectedProductTypes: [],
      conditionalIds: [],
      gstStatus: 'gst_enrolment',
      healthBusinessType: null,
      signatureStatus: 'VERIFIED',
      businesses: [{ id: 'business-1', documents: [] }],
    });
    await expect(
      service.updateSellerStatus(
        '00000000-0000-4000-8000-000000000002',
        { action: 'approve' },
        actor,
      ),
    ).rejects.toThrow('Cannot approve this seller until required verification documents');
  });

  it('persists seller approval and an audit record', async () => {
    transaction.sellerProfile.findFirst.mockResolvedValue({
      userId: '00000000-0000-4000-8000-000000000002',
      sellerType: 'individual',
      selectedProductTypes: [],
      conditionalIds: [],
      gstStatus: 'gst_enrolment',
      healthBusinessType: null,
      signatureStatus: 'VERIFIED',
      businesses: [{ id: 'business-1', documents: ['pan', 'photo_id', 'address_proof', 'bank_proof', 'gst_enrolment'].map((type) => ({ type })) }],
    });

    await service.updateSellerStatus(
      '00000000-0000-4000-8000-000000000002',
      { action: 'approve' },
      actor,
    );

    expect(transaction.sellerProfile.update).toHaveBeenCalledWith({
      where: { userId: '00000000-0000-4000-8000-000000000002' },
      data: {
        verificationStatus: VerificationStatus.APPROVED,
        statusReason: null,
      },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'Seller approved' }),
      }),
    );
    expect(prismaMock.$transaction).toHaveBeenCalled();
  });

  it('blocks seller approval until the agreement signature is verified', async () => {
    transaction.sellerProfile.findFirst.mockResolvedValue({
      userId: '00000000-0000-4000-8000-000000000002',
      signatureStatus: 'NOT_STARTED',
    });

    await expect(service.updateSellerStatus(
      '00000000-0000-4000-8000-000000000002',
      { action: 'approve' },
      actor,
    )).rejects.toThrow('eSign must be verified');
    expect(transaction.business.updateMany).not.toHaveBeenCalled();
  });

  it('revokes seller refresh tokens when suspending the account', async () => {
    transaction.sellerProfile.findFirst.mockResolvedValue({
      userId: '00000000-0000-4000-8000-000000000002',
    });

    await service.updateSellerStatus(
      '00000000-0000-4000-8000-000000000002',
      { action: 'suspend', reason: 'Fraud' },
      actor,
    );

    expect(transaction.user.update).toHaveBeenCalledWith({
      where: { id: '00000000-0000-4000-8000-000000000002' },
      data: { status: UserStatus.SUSPENDED },
    });
    expect(transaction.refreshToken.updateMany).toHaveBeenCalled();
  });

  it('requires an authenticated admin role for customer management routes', () => {
    const controller = new AdminController(
      {} as AdminService,
      {} as VerificationService,
    );
    const customer: AuthUser = {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Customer One',
      email: 'customer@example.test',
      role: 'customer',
      status: 'active',
    };

    expect(() => controller.customers(customer)).toThrow(ForbiddenException);
  });
});
