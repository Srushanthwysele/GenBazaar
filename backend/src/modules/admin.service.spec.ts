import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  BusinessActivationStatus,
  BusinessStatus,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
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
    business: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
    },
    businessDocument: { updateMany: jest.fn() },
    $queryRaw: jest.fn(),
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
    business: { findMany: jest.fn() },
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

  it('updates a product collection tier with optimistic concurrency and an audit record', async () => {
    const updatedAt = new Date('2026-12-01T00:00:00.000Z');
    const productId = '00000000-0000-4000-8000-000000000020';
    transaction.product.findUnique.mockResolvedValue({
      id: productId,
      updatedAt,
      sellerMetadata: { brand: 'Listed brand', sellerNote: 'Original metadata' },
    });
    transaction.product.updateMany.mockResolvedValue({ count: 1 });

    await expect(service.updateProductCollectionTier(
      productId,
      'PREMIUM',
      actor,
      updatedAt.toISOString(),
    )).resolves.toEqual({ productId, collectionTier: 'PREMIUM' });

    expect(transaction.product.updateMany).toHaveBeenCalledWith({
      where: { id: productId, updatedAt },
      data: {
        sellerMetadata: {
          brand: 'Listed brand',
          sellerNote: 'Original metadata',
          collectionTier: 'PREMIUM',
        },
      },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        action: 'Product collection tier updated',
        actorId: actor.id,
        details: JSON.stringify({ collectionTier: 'PREMIUM' }),
      }),
    }));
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
            status: BusinessStatus.DRAFT,
            activationStatus: BusinessActivationStatus.DRAFT,
            activationReviewReason: null,
            activationRequestedAt: null,
            activationReviewedAt: null,
            activationReviewer: null,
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
        sellerAccountStatus: 'active',
        sellerVerificationStatus: 'pending',
        businessStatus: 'draft',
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
      verificationStatus: VerificationStatus.PENDING,
      user: { status: UserStatus.ACTIVE },
      businesses: [{
        id: 'business-1',
        status: BusinessStatus.DRAFT,
        documents: [],
      }],
    });
    await expect(
      service.updateSellerStatus(
        '00000000-0000-4000-8000-000000000002',
        { action: 'approve' },
        actor,
      ),
    ).rejects.toThrow('Approve every required verification document first');
    expect(transaction.business.updateMany).not.toHaveBeenCalled();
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
      verificationStatus: VerificationStatus.PENDING,
      user: { status: UserStatus.ACTIVE },
      businesses: [{
        id: 'business-1',
        status: BusinessStatus.DRAFT,
        documents: ['pan', 'photo_id', 'address_proof', 'bank_proof', 'gst_enrolment'].map((type) => ({
          type,
          status: VerificationStatus.APPROVED,
          version: 1,
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
        })),
      }],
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
    expect(transaction.business.updateMany).not.toHaveBeenCalled();
    expect(transaction.businessDocument.updateMany).not.toHaveBeenCalled();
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
      gstStatus: 'gst_enrolment',
      conditionalIds: [],
      verificationStatus: VerificationStatus.PENDING,
      user: { status: UserStatus.ACTIVE },
      businesses: [{
        id: 'business-1',
        status: BusinessStatus.DRAFT,
        documents: ['pan', 'photo_id', 'address_proof', 'bank_proof', 'gst_enrolment'].map((type) => ({
          type,
          status: VerificationStatus.APPROVED,
          version: 1,
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
        })),
      }],
    });

    await expect(service.updateSellerStatus(
      '00000000-0000-4000-8000-000000000002',
      { action: 'approve' },
      actor,
    )).rejects.toThrow('eSign must be verified');
    expect(transaction.business.updateMany).not.toHaveBeenCalled();
  });

  it('lists pending business activation requests with business and compliance details', async () => {
    prismaMock.business.findMany.mockResolvedValue([{
      id: 'business-1',
      sellerId: 'seller-profile-1',
      name: 'Synthetic shop',
      description: 'Synthetic business description',
      businessType: 'individual',
      ownerName: 'Synthetic seller',
      subcategory: null,
      yearEstablished: null,
      addressLine: '1 Test Street',
      area: null,
      district: null,
      city: 'Test City',
      state: 'Test State',
      postalCode: '500001',
      pickupAddress: null,
      landmark: null,
      ownerPhone: '+919876543210',
      businessPhone: null,
      businessEmail: 'seller@example.test',
      whatsapp: null,
      openingHours: null,
      status: BusinessStatus.DRAFT,
      activationStatus: BusinessActivationStatus.PENDING,
      activationRequestedAt: new Date('2026-12-02T00:00:00.000Z'),
      activationReviewReason: null,
      activationReviewedAt: null,
      activationReviewer: null,
      categories: [{ id: 'category-1', name: 'General', active: true, parent: null }],
      documents: [{
        id: 'document-1',
        name: 'PAN',
        type: 'pan',
        status: VerificationStatus.APPROVED,
        version: 1,
        reason: null,
        reviewerName: 'Verification Admin',
        reviewedAt: new Date('2026-12-02T00:00:00.000Z'),
        submittedAt: new Date('2026-12-01T00:00:00.000Z'),
      }],
      seller: {
        verificationStatus: VerificationStatus.APPROVED,
        gstStatus: 'gst_enrolment',
        conditionalIds: [],
        user: {
          id: 'seller-user-1',
          name: 'Synthetic seller',
          email: 'seller@example.test',
          phone: '+919876543210',
          status: UserStatus.ACTIVE,
        },
      },
    }]);

    await expect(service.listBusinessActivationRequests()).resolves.toMatchObject([
      {
        id: 'business-1',
        name: 'Synthetic shop',
        activationStatus: 'pending',
        seller: {
          id: 'seller-user-1',
          verificationStatus: 'approved',
          accountStatus: 'active',
        },
        documents: [
          { type: 'pan', required: true, current: true, status: 'approved' },
        ],
      },
    ]);
  });

  it('approves a pending business only with approved seller and required documents, then audits the decision', async () => {
    transaction.business.findUnique.mockResolvedValue({
      id: 'business-1',
      sellerId: 'seller-profile-1',
      status: BusinessStatus.DRAFT,
      activationStatus: BusinessActivationStatus.PENDING,
      seller: {
        verificationStatus: VerificationStatus.APPROVED,
        gstStatus: 'gst_enrolment',
        conditionalIds: [],
        user: { status: UserStatus.ACTIVE },
      },
      documents: ['pan', 'photo_id', 'address_proof', 'bank_proof', 'gst_enrolment'].map((type) => ({
        type,
        status: VerificationStatus.APPROVED,
        version: 1,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
      })),
    });
    transaction.business.updateMany.mockResolvedValue({ count: 1 });

    await expect(service.reviewBusinessActivation(
      'business-1',
      { decision: 'approve' },
      actor,
    )).resolves.toEqual({
      businessId: 'business-1',
      decision: 'approve',
      reason: null,
    });

    expect(transaction.business.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        id: 'business-1',
        status: BusinessStatus.DRAFT,
        activationStatus: BusinessActivationStatus.PENDING,
      },
      data: expect.objectContaining({
        status: BusinessStatus.ACTIVE,
        activationStatus: BusinessActivationStatus.APPROVED,
        activationReviewedBy: actor.id,
      }),
    }));
    expect(transaction.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        action: 'Business activation approved',
        record: 'business-1',
        actorId: actor.id,
      }),
    }));
  });

  it('does not require GST documents when the seller has no GST status selected', async () => {
    transaction.business.findUnique.mockResolvedValue({
      id: 'business-1',
      sellerId: 'seller-profile-1',
      status: BusinessStatus.DRAFT,
      activationStatus: BusinessActivationStatus.PENDING,
      seller: {
        verificationStatus: VerificationStatus.APPROVED,
        gstStatus: null,
        conditionalIds: [],
        user: { status: UserStatus.ACTIVE },
      },
      documents: ['pan', 'photo_id', 'address_proof', 'bank_proof'].map(
        (type) => ({
          type,
          status: VerificationStatus.APPROVED,
          version: 1,
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
        }),
      ),
    });
    transaction.business.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      service.reviewBusinessActivation(
        'business-1',
        { decision: 'approve' },
        actor,
      ),
    ).resolves.toEqual({
      businessId: 'business-1',
      decision: 'approve',
      reason: null,
    });
  });

  it('requires a rejection reason and lets the Admin reject a pending activation request', async () => {
    await expect(service.reviewBusinessActivation(
      'business-1',
      { decision: 'reject' },
      actor,
    )).rejects.toThrow('Provide a reason');
    expect(prismaMock.$transaction).not.toHaveBeenCalled();

    transaction.business.findUnique.mockResolvedValue({
      id: 'business-1',
      sellerId: 'seller-profile-1',
      status: BusinessStatus.DRAFT,
      activationStatus: BusinessActivationStatus.PENDING,
      seller: {
        verificationStatus: VerificationStatus.PENDING,
        gstStatus: null,
        conditionalIds: [],
        user: { status: UserStatus.ACTIVE },
      },
      documents: [],
    });
    transaction.business.updateMany.mockResolvedValue({ count: 1 });

    await service.reviewBusinessActivation(
      'business-1',
      { decision: 'reject', reason: 'Correct the submitted business address.' },
      actor,
    );

    expect(transaction.business.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        activationStatus: BusinessActivationStatus.REJECTED,
        activationReviewReason: 'Correct the submitted business address.',
      }),
    }));
    expect(transaction.business.updateMany.mock.calls[0][0].data).not.toHaveProperty('status');
    expect(transaction.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        action: 'Business activation rejected',
        details: JSON.stringify({
          sellerId: 'seller-profile-1',
          reason: 'Correct the submitted business address.',
        }),
      }),
    }));
  });

  it('blocks business approval while seller verification is pending or required documents are not approved', async () => {
    transaction.business.findUnique.mockResolvedValue({
      id: 'business-1',
      sellerId: 'seller-profile-1',
      status: BusinessStatus.DRAFT,
      activationStatus: BusinessActivationStatus.PENDING,
      seller: {
        verificationStatus: VerificationStatus.PENDING,
        gstStatus: null,
        conditionalIds: [],
        user: { status: UserStatus.ACTIVE },
      },
      documents: [],
    });

    await expect(service.reviewBusinessActivation(
      'business-1',
      { decision: 'approve' },
      actor,
    )).rejects.toThrow('Seller verification status is pending');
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
    expect(() => controller.auditLogs(customer)).toThrow(ForbiddenException);
    expect(() => controller.reviewBusinessActivation(
      customer,
      '00000000-0000-4000-8000-000000000002',
      { decision: 'approve' },
    )).toThrow(ForbiddenException);
  });

  it('does not allow Operations Admins to approve seller or business eligibility', () => {
    const controller = new AdminController(
      {} as AdminService,
      {} as VerificationService,
    );
    const operationsAdmin: AuthUser = {
      ...actor,
      adminRole: 'operations_admin',
    };

    expect(() => controller.reviewBusinessActivation(
      operationsAdmin,
      '00000000-0000-4000-8000-000000000002',
      { decision: 'approve' },
    )).toThrow(ForbiddenException);
  });

  it('restricts persistent audit log access to Super Admins', () => {
    const controller = new AdminController(
      {} as AdminService,
      {} as VerificationService,
    );
    const operationsAdmin: AuthUser = {
      ...actor,
      adminRole: 'operations_admin',
    };

    expect(() => controller.auditLogs(operationsAdmin)).toThrow(ForbiddenException);
  });
});
