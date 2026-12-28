import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { SellersService } from './sellers.service';
import { VerificationDocumentStorageService } from './verification-document-storage.service';
import { VerificationService } from './verification.service';

type DocumentUpdateManyInput = {
  where: {
    id?: string;
    submissionId?: string;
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
      updateMany: jest.fn(),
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
    updateManyDocuments.mockImplementation((input: DocumentUpdateManyInput) => {
      updateManyInput = input;
      return Promise.resolve({ count: 1 });
    });
    prisma.sellerVerificationSubmission.updateMany.mockResolvedValue({
      count: 1,
    });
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

  it('returns draft document status separately from the seller submission status', async () => {
    prisma.sellerProfile.findUnique.mockResolvedValue({
      sellerType: 'individual',
      selectedProductTypes: [],
      selectedHealthTypes: [],
      conditionalIds: [],
      gstStatus: null,
      healthBusinessType: null,
      verificationStatus: VerificationStatus.DRAFT,
      statusReason: null,
      user: {
        id: 'seller-1',
        name: 'Synthetic Seller',
        email: 'seller@example.test',
        phone: null,
      },
      businesses: [
        {
          id: 'business-1',
          name: 'Synthetic Shop',
          documents: [
            {
              id: 'document-1',
              name: 'PAN proof',
              type: 'pan',
              originalFilename: 'pan.pdf',
              mimeType: 'application/pdf',
              fileSize: 64,
              version: 1,
              status: VerificationStatus.DRAFT,
              reason: null,
              reviewedBy: null,
              reviewerName: null,
              reviewedAt: null,
              submittedAt: null,
              createdAt: new Date('2026-12-23T00:00:00Z'),
              submissionId: null,
            },
          ],
        },
      ],
      verificationSubmissions: [],
    });

    await expect(service.getSellerStatus('seller-1')).resolves.toMatchObject({
      status: 'not_submitted',
      documents: [{ id: 'document-1', status: 'draft' }],
    });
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

  it('does not allow an approved seller to resubmit and lose approval', async () => {
    prisma.sellerProfile.findUnique.mockResolvedValue({
      id: 'seller-profile-1',
      verificationStatus: VerificationStatus.APPROVED,
      businesses: [{ id: 'business-1' }],
    });

    await expect(
      service.submitSellerVerification('seller-1'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.sellerVerificationSubmission.create).not.toHaveBeenCalled();
    expect(prisma.sellerProfile.update).not.toHaveBeenCalled();
  });

  it('retries a serialization conflict so concurrent submissions return a conflict', async () => {
    prisma.$transaction.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError(
        'Transaction failed due to a write conflict.',
        { code: 'P2034', clientVersion: 'test' },
      ),
    );
    prisma.sellerProfile.findUnique.mockResolvedValue({
      id: 'seller-profile-1',
      verificationStatus: VerificationStatus.PENDING,
      businesses: [{ id: 'business-1' }],
    });
    prisma.sellerVerificationSubmission.findFirst.mockResolvedValue({
      id: 'submission-1',
    });

    await expect(
      service.submitSellerVerification('seller-1'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
  });

  it('submits every draft file for a multiple-file requirement', async () => {
    const requiredDocuments = [
      'pan',
      'photo_id',
      'address_proof',
      'bank_proof',
    ].map((type, index) => ({
      id: `single-${index}`,
      type,
      status: VerificationStatus.DRAFT,
      submissionId: null,
      version: 1,
      mimeType: 'application/pdf',
      fileUrl: `${index + 1}-document.pdf`,
    }));
    const multipleDocuments = ['certificate-1', 'certificate-2'].map(
      (id, index) => ({
        id,
        type: 'bis_certificate',
        status: VerificationStatus.DRAFT,
        submissionId: null,
        version: index + 1,
        mimeType: 'application/pdf',
        fileUrl: `${index + 5}-document.pdf`,
      }),
    );
    prisma.sellerProfile.findUnique.mockResolvedValue({
      id: 'seller-profile-1',
      sellerType: 'individual',
      selectedProductTypes: [],
      selectedHealthTypes: [],
      conditionalIds: ['electronics_bis'],
      gstStatus: null,
      healthBusinessType: null,
      verificationStatus: VerificationStatus.DRAFT,
      businesses: [{ id: 'business-1' }],
    });
    prisma.sellerVerificationSubmission.findFirst.mockResolvedValue(null);
    prisma.businessDocument.findMany
      .mockResolvedValueOnce([...requiredDocuments, ...multipleDocuments])
      .mockResolvedValueOnce([]);
    prisma.sellerVerificationSubmission.create.mockResolvedValue({
      id: 'submission-1',
      submittedAt: new Date('2026-12-23T00:00:00Z'),
    });

    await service.submitSellerVerification('seller-1');

    expect(updateManyDocuments).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: {
            in: [
              'single-0',
              'single-1',
              'single-2',
              'single-3',
              'certificate-1',
              'certificate-2',
            ],
          },
        },
      }),
    );
  });

  it('requires every file in a multiple-file requirement to be approved', async () => {
    prisma.sellerVerificationSubmission.findUnique.mockResolvedValue({
      id: 'submission-1',
      status: VerificationStatus.PENDING,
      requiredDocumentTypes: ['bis_certificate'],
      seller: {
        id: 'seller-profile-1',
        userId: 'seller-1',
        user: { status: 'ACTIVE' },
      },
    });
    prisma.businessDocument.findMany.mockResolvedValue([
      {
        type: 'bis_certificate',
        status: VerificationStatus.APPROVED,
        submissionId: 'submission-1',
      },
      {
        type: 'bis_certificate',
        status: VerificationStatus.PENDING,
        submissionId: 'submission-1',
      },
    ]);

    await expect(
      service.reviewSubmission(
        'submission-1',
        { status: 'approved' },
        { id: 'admin-1', name: 'Verification Admin' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.sellerVerificationSubmission.update).not.toHaveBeenCalled();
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

  it('rejects a document review when another Admin already reviewed it', async () => {
    prisma.businessDocument.findUnique.mockResolvedValue({
      id: 'document-1',
      status: VerificationStatus.PENDING,
      submissionId: 'submission-1',
      business: { seller: { id: 'seller-profile-1', userId: 'seller-1' } },
    });
    prisma.sellerVerificationSubmission.findUnique.mockResolvedValue({
      id: 'submission-1',
      status: VerificationStatus.PENDING,
    });
    updateManyDocuments.mockResolvedValue({ count: 0 });

    await expect(
      service.reviewDocument(
        'document-1',
        { status: 'approved' },
        { id: 'admin-1', name: 'Verification Admin' },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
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
    expect(prisma.sellerVerificationSubmission.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'submission-1',
          status: VerificationStatus.PENDING,
        },
      }),
    );
  });

  it('rejects a submission review when another Admin already reviewed it', async () => {
    prisma.sellerVerificationSubmission.findUnique.mockResolvedValue({
      id: 'submission-1',
      status: VerificationStatus.PENDING,
      seller: {
        id: 'seller-profile-1',
        userId: 'seller-1',
        user: { status: 'ACTIVE' },
      },
    });
    prisma.sellerVerificationSubmission.updateMany.mockResolvedValue({
      count: 0,
    });

    await expect(
      service.reviewSubmission(
        'submission-1',
        { status: 'rejected', reason: 'Synthetic rejection reason.' },
        { id: 'admin-1', name: 'Verification Admin' },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.sellerProfile.update).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });
});
