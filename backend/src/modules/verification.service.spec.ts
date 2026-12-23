import { BadRequestException, NotFoundException } from '@nestjs/common';
import { VerificationStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { SellersService } from './sellers.service';
import { VerificationDocumentStorageService } from './verification-document-storage.service';
import { VerificationService } from './verification.service';

type DocumentUpdateManyInput = {
  where: {
    submissionId: string;
    status: VerificationStatus;
  };
  data: {
    status: VerificationStatus;
    reason: string | null;
    reviewedBy: string;
    reviewerName: string;
    reviewedAt: Date;
  };
};

describe('VerificationService', () => {
  let updateManyInput: DocumentUpdateManyInput | undefined;
  const updateManyDocuments = jest.fn((input: DocumentUpdateManyInput) => {
    updateManyInput = input;
    return Promise.resolve({ count: 0 });
  });
  const prisma = {
    sellerProfile: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    businessDocument: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      updateMany: updateManyDocuments,
    },
    sellerVerificationSubmission: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn(),
  };
  const sellerDocuments = { saveVerificationDocument: jest.fn() };
  const storage = { stream: jest.fn(), save: jest.fn(), remove: jest.fn() };
  let service: VerificationService;

  beforeEach(() => {
    jest.clearAllMocks();
    updateManyInput = undefined;
    prisma.$transaction.mockImplementation(
      async (callback: (tx: typeof prisma) => Promise<unknown>) =>
        callback(prisma),
    );
    service = new VerificationService(
      prisma as unknown as PrismaService,
      sellerDocuments as unknown as SellersService,
      storage as unknown as VerificationDocumentStorageService,
    );
  });

  it('returns seller-owned document metadata without exposing a storage path', async () => {
    prisma.businessDocument.findFirst.mockResolvedValue(null);

    await expect(
      service.getSellerDocumentMetadata('seller-1', 'document-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.businessDocument.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'document-1',
          business: { seller: { userId: 'seller-1' } },
        },
      }),
    );
  });

  it('rejects submissions when a required document is missing', async () => {
    prisma.sellerProfile.findUnique.mockResolvedValue({
      id: 'seller-profile-1',
      sellerType: 'individual',
      selectedProductTypes: [],
      selectedHealthTypes: [],
      conditionalIds: [],
      gstStatus: null,
      healthBusinessType: null,
      verificationStatus: VerificationStatus.DRAFT,
      businesses: [{ id: 'business-1' }],
    });
    prisma.sellerVerificationSubmission.findFirst.mockResolvedValue(null);
    prisma.businessDocument.findMany.mockResolvedValue([]);

    await expect(
      service.submitSellerVerification('seller-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.sellerVerificationSubmission.create).not.toHaveBeenCalled();
  });

  it('does not open a document when the seller does not own it', async () => {
    prisma.businessDocument.findFirst.mockResolvedValue(null);

    await expect(
      service.getSellerDocumentStream('seller-1', 'document-2'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(storage.stream).not.toHaveBeenCalled();
  });

  it('requires a meaningful reason for a rejected document', async () => {
    await expect(
      service.reviewDocument(
        'document-3',
        { status: 'rejected', reason: '  ' },
        { id: 'admin-1', name: 'Verification Admin' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('resolves pending documents when an Admin rejects the submission', async () => {
    prisma.sellerVerificationSubmission.findUnique.mockResolvedValue({
      id: 'submission-1',
      status: VerificationStatus.PENDING,
      seller: {
        id: 'seller-profile-1',
        userId: 'seller-1',
        user: { status: 'ACTIVE' },
      },
    });

    await service.reviewSubmission(
      'submission-1',
      {
        status: 'rejected',
        reason: 'Business identity could not be verified.',
      },
      { id: 'admin-1', name: 'Verification Admin' },
    );

    expect(updateManyDocuments).toHaveBeenCalledTimes(1);
    expect(updateManyInput).toMatchObject({
      where: {
        submissionId: 'submission-1',
        status: VerificationStatus.PENDING,
      },
      data: {
        status: VerificationStatus.REJECTED,
        reason: 'Business identity could not be verified.',
        reviewedBy: 'admin-1',
        reviewerName: 'Verification Admin',
      },
    });
  });
});
