import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, VerificationStatus, UserStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { VerificationReviewDto } from './dto/verification-review.dto';
import {
  VerificationDocumentStorageService,
  type VerificationDocumentUpload,
} from './verification-document-storage.service';
import { SellersService } from './sellers.service';

type RequirementProfile = {
  sellerType: string | null;
  selectedProductTypes: string[];
  selectedHealthTypes: string[];
  conditionalIds: string[];
  gstStatus: string | null;
  healthBusinessType: string | null;
};

const DOCUMENT_LABELS: Record<string, string> = {
  pan: 'PAN proof',
  photo_id: 'Owner identity proof',
  address_proof: 'Business address proof',
  bank_proof: 'Bank account proof',
  udyam: 'Udyam/MSME certificate',
  business_registration: 'Business registration certificate',
  shop_permission: 'Shop or local trade permission',
  letter_of_authority: 'Owner or entity authorisation letter',
  manufacturing_licence: 'Manufacturing or premises licence',
  importer_exporter_code: 'Importer Exporter Code (IEC)',
  import_compliance: 'Import compliance document',
  fssai: 'FSSAI registration or licence',
  bis_certificate: 'Applicable BIS certificate',
  brand_authorisation: 'Brand authorisation or supplier evidence',
  cosmetics_manufacturing_licence: 'Cosmetics manufacturing licence',
  cosmetics_import_registration: 'Cosmetics import registration',
  gst_registration: 'GST registration certificate',
  gst_enrolment: 'GST portal enrolment proof',
  retail_drug_licence: 'Applicable retail drug licence',
  registered_pharmacist_certificate: 'Registered pharmacist certificate',
};

const OPTIONAL_DOCUMENTS = ['udyam', 'business_registration'];
const MULTIPLE_DOCUMENT_TYPES = new Set([
  'import_compliance',
  'bis_certificate',
  'brand_authorisation',
  'cosmetics_manufacturing_licence',
  'cosmetics_import_registration',
]);
const CONDITIONAL_DOCUMENTS: Record<string, string> = {
  shop_permission: 'shop_permission',
  registrant_authorisation: 'letter_of_authority',
  manufacturing_licence: 'manufacturing_licence',
  import_export: 'importer_exporter_code',
  electronics_bis: 'bis_certificate',
  electronics_brand_authorisation: 'brand_authorisation',
  beauty_manufacturing: 'cosmetics_manufacturing_licence',
  beauty_import: 'cosmetics_import_registration',
};

function documentRequirements(profile: RequirementProfile) {
  const required = new Set(['pan', 'photo_id', 'address_proof', 'bank_proof']);
  if (profile.gstStatus === 'gst_registered') {
    required.add('gst_registration');
  } else if (profile.gstStatus === 'gst_enrolment') {
    required.add('gst_enrolment');
  }
  if (profile.selectedProductTypes.includes('food')) required.add('fssai');
  for (const [condition, type] of Object.entries(CONDITIONAL_DOCUMENTS)) {
    if (profile.conditionalIds.includes(condition)) required.add(type);
  }
  if (
    profile.selectedProductTypes.includes('healthcare') &&
    profile.healthBusinessType === 'medical_shop'
  ) {
    required.add('retail_drug_licence');
    required.add('registered_pharmacist_certificate');
  }
  return [
    ...[...required].map((type) => ({
      type,
      label: DOCUMENT_LABELS[type] ?? type,
      required: true,
      multiple: MULTIPLE_DOCUMENT_TYPES.has(type),
    })),
    ...OPTIONAL_DOCUMENTS.filter((type) => !required.has(type)).map((type) => ({
      type,
      label: DOCUMENT_LABELS[type] ?? type,
      required: false,
      multiple: MULTIPLE_DOCUMENT_TYPES.has(type),
    })),
  ];
}

function publicStatus(status: VerificationStatus): string {
  if (status === VerificationStatus.DRAFT) return 'not_submitted';
  return status.toLowerCase();
}

function isSerializationConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2034'
  );
}

function documentResponse(
  document: {
    id: string;
    name: string;
    type: string;
    originalFilename: string | null;
    mimeType: string | null;
    fileSize: number | null;
    version: number;
    status: VerificationStatus;
    reason: string | null;
    reviewedBy: string | null;
    reviewerName?: string | null;
    reviewedAt: Date | null;
    submittedAt: Date | null;
    createdAt: Date;
    submissionId?: string | null;
  },
  requiredTypes: Set<string>,
) {
  return {
    id: document.id,
    type: document.type,
    label: DOCUMENT_LABELS[document.type] ?? document.name,
    originalFilename: document.originalFilename ?? document.name,
    mimeType: document.mimeType,
    fileSize: document.fileSize,
    version: document.version,
    status:
      document.status === VerificationStatus.DRAFT
        ? 'draft'
        : publicStatus(document.status),
    required: requiredTypes.has(document.type),
    reason: document.reason,
    reviewerId: document.reviewedBy,
    reviewerName: document.reviewerName ?? null,
    reviewedAt: document.reviewedAt?.toISOString() ?? null,
    submittedAt: document.submittedAt?.toISOString() ?? null,
    uploadedAt: document.createdAt.toISOString(),
    submissionId: document.submissionId ?? null,
  };
}

@Injectable()
export class VerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sellers: SellersService,
    private readonly documentStorage: VerificationDocumentStorageService,
  ) {}

  async getSellerStatus(userId: string) {
    const seller = await this.getSellerContext(userId);
    const business = seller.businesses[0];
    if (!business) {
      throw new NotFoundException('Seller business profile was not found.');
    }
    const requirements = documentRequirements(seller);
    const requiredTypes = new Set(
      requirements.filter((item) => item.required).map((item) => item.type),
    );
    return {
      status: publicStatus(seller.verificationStatus),
      reason: seller.statusReason,
      seller: {
        id: seller.user.id,
        name: seller.user.name,
        email: seller.user.email,
        phone: seller.user.phone,
        accountStatus: seller.user.status?.toLowerCase() ?? 'not_submitted',
        sellerType: seller.sellerType,
      },
      business: {
        id: business.id,
        name: business.name,
        status: business.status?.toLowerCase() ?? 'not_submitted',
      },
      requirements,
      documents: business.documents.map((document) =>
        documentResponse(document, requiredTypes),
      ),
      history: seller.verificationSubmissions.map((submission) => ({
        id: submission.id,
        status: publicStatus(submission.status),
        reason: submission.reason,
        submittedAt: submission.submittedAt.toISOString(),
        reviewedAt: submission.reviewedAt?.toISOString() ?? null,
        reviewer: submission.reviewer?.name ?? null,
        documents: submission.documents.map((document) =>
          documentResponse(document, requiredTypes),
        ),
      })),
    };
  }

  async getSellerRequirements(userId: string) {
    const seller = await this.getSellerContext(userId);
    return {
      requirements: documentRequirements(seller),
      businessType: seller.sellerType,
    };
  }

  async getSellerDocuments(userId: string) {
    const seller = await this.getSellerContext(userId);
    const business = seller.businesses[0];
    if (!business) {
      throw new NotFoundException('Seller business profile was not found.');
    }
    const requiredTypes = new Set(
      documentRequirements(seller)
        .filter((item) => item.required)
        .map((item) => item.type),
    );
    return business.documents.map((document) =>
      documentResponse(document, requiredTypes),
    );
  }

  async uploadReplacement(
    userId: string,
    documentId: string,
    file: VerificationDocumentUpload,
  ) {
    const document = await this.prisma.businessDocument.findFirst({
      where: {
        id: documentId,
        business: { seller: { userId } },
      },
      select: { id: true, type: true, status: true },
    });
    if (!document) {
      throw new NotFoundException(
        'Seller verification document was not found.',
      );
    }
    const sellerStatus = await this.prisma.sellerProfile.findFirst({
      where: { userId },
      select: { verificationStatus: true },
    });
    const documentRequiresReplacement =
      document.status === VerificationStatus.REJECTED ||
      document.status === VerificationStatus.CHANGES_REQUESTED;
    const profileStatus =
      sellerStatus?.verificationStatus ?? VerificationStatus.DRAFT;
    const submissionRequiresResubmission =
      profileStatus === VerificationStatus.REJECTED ||
      profileStatus === VerificationStatus.CHANGES_REQUESTED;
    if (!documentRequiresReplacement && !submissionRequiresResubmission) {
      throw new ConflictException(
        'Only a rejected document or one requiring changes can be replaced.',
      );
    }
    const requirements = await this.getSellerRequirements(userId);
    if (
      !requirements.requirements.some((item) => item.type === document.type)
    ) {
      throw new BadRequestException(
        'This document type is no longer required for the seller profile.',
      );
    }
    return this.sellers.saveVerificationDocument(userId, document.type, file);
  }

  async submitSellerVerification(userId: string) {
    const submit = () => this.prisma.$transaction(
      async (tx) => {
        const seller = await tx.sellerProfile.findUnique({
          where: { userId },
          select: {
            id: true,
            sellerType: true,
            selectedProductTypes: true,
            selectedHealthTypes: true,
            conditionalIds: true,
            gstStatus: true,
            healthBusinessType: true,
            verificationStatus: true,
            businesses: {
              orderBy: { createdAt: 'asc' },
              take: 1,
              select: { id: true },
            },
          },
        });
        if (!seller) {
          throw new NotFoundException('Seller account was not found.');
        }
        const business = seller.businesses[0];
        if (!business) {
          throw new NotFoundException('Seller business profile was not found.');
        }
        if (seller.verificationStatus === VerificationStatus.APPROVED) {
          throw new ConflictException(
            'Seller verification is already approved.',
          );
        }
        const openSubmission = await tx.sellerVerificationSubmission.findFirst({
          where: {
            sellerId: seller.id,
            status: VerificationStatus.PENDING,
          },
          select: { id: true },
        });
        if (openSubmission) {
          throw new ConflictException(
            'A seller verification submission is already under review.',
          );
        }

        const requirements = documentRequirements(seller);
        const requiredTypes = requirements
          .filter((item) => item.required)
          .map((item) => item.type);
        const allDocuments = await tx.businessDocument.findMany({
          where: {
            businessId: business.id,
            type: { in: requiredTypes },
          },
          orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
        });
        const latestByType = new Map<string, (typeof allDocuments)[number]>();
        for (const document of allDocuments) {
          if (!latestByType.has(document.type)) {
            latestByType.set(document.type, document);
          }
        }
        const missing = requiredTypes.filter((type) => {
          const documents = allDocuments.filter(
            (document) => document.type === type,
          );
          if (MULTIPLE_DOCUMENT_TYPES.has(type)) {
            return !documents.some(
              (document) =>
                document.status === VerificationStatus.DRAFT ||
                document.status === VerificationStatus.APPROVED ||
                (document.status === VerificationStatus.PENDING &&
                  Boolean(document.submissionId)),
            );
          }
          const document = latestByType.get(type);
          return (
            !document ||
            document.status === VerificationStatus.REJECTED ||
            document.status === VerificationStatus.CHANGES_REQUESTED ||
            (document.status === VerificationStatus.PENDING &&
              !document.submissionId)
          );
        });
        if (missing.length) {
          throw new BadRequestException(
            `Upload or replace all required documents before submitting: ${missing.map((type) => DOCUMENT_LABELS[type] ?? type).join(', ')}.`,
          );
        }
        const requiresCorrection =
          seller.verificationStatus === VerificationStatus.REJECTED ||
          seller.verificationStatus === VerificationStatus.CHANGES_REQUESTED;
        if (
          requiresCorrection &&
          !allDocuments.some(
            (document) =>
              requiredTypes.includes(document.type) &&
              document.status === VerificationStatus.DRAFT,
          )
        ) {
          throw new BadRequestException(
            'Upload at least one corrected required document before resubmitting.',
          );
        }

        const unusableLegacyDocuments = requiredTypes.filter((type) => {
          const latestDocument = latestByType.get(type);
          const documents = MULTIPLE_DOCUMENT_TYPES.has(type)
            ? allDocuments.filter((document) => document.type === type)
            : latestDocument
              ? [latestDocument]
              : [];
          return documents.some(
            (document) =>
              document.status === VerificationStatus.APPROVED &&
              (!document.mimeType ||
                !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(pdf|jpg|png)$/i.test(
                  document.fileUrl,
                )),
          );
        });
        if (unusableLegacyDocuments.length) {
          throw new BadRequestException(
            `Re-upload legacy documents before submitting: ${unusableLegacyDocuments.map((type) => DOCUMENT_LABELS[type] ?? type).join(', ')}.`,
          );
        }

        const now = new Date();
        const submission = await tx.sellerVerificationSubmission.create({
          data: {
            sellerId: seller.id,
            status: VerificationStatus.PENDING,
            requiredDocumentTypes: requiredTypes,
            submittedAt: now,
          },
          select: { id: true, submittedAt: true },
        });
        const documentIdsToSubmit = [
          ...[
            ...[...latestByType.values()].filter(
              (document) => !MULTIPLE_DOCUMENT_TYPES.has(document.type),
            ),
            ...allDocuments.filter((document) =>
              MULTIPLE_DOCUMENT_TYPES.has(document.type),
            ),
          ]
            .filter(
              (document) =>
                document.status === VerificationStatus.DRAFT ||
                document.status === VerificationStatus.PENDING,
            )
            .map((document) => document.id),
          ...(
            await tx.businessDocument.findMany({
              where: {
                businessId: business.id,
                status: VerificationStatus.DRAFT,
                submissionId: null,
                type: { notIn: requiredTypes },
              },
              select: { id: true },
            })
          ).map((document) => document.id),
        ];
        await tx.businessDocument.updateMany({
          where: {
            id: { in: documentIdsToSubmit },
          },
          data: {
            status: VerificationStatus.PENDING,
            submissionId: submission.id,
            submittedAt: now,
          },
        });
        await tx.sellerProfile.update({
          where: { id: seller.id },
          data: {
            verificationStatus: VerificationStatus.PENDING,
            statusReason: null,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: userId,
            action: 'Seller verification submitted',
            record: userId,
            details: JSON.stringify({
              submissionId: submission.id,
              requiredDocumentTypes: requiredTypes,
            }),
          },
        });
        return {
          id: submission.id,
          status: 'pending',
          submittedAt: submission.submittedAt.toISOString(),
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    try {
      return await submit();
    } catch (error) {
      if (!isSerializationConflict(error)) throw error;
      return submit();
    }
  }

  async getSellerDocumentMetadata(userId: string, documentId: string) {
    const document = await this.prisma.businessDocument.findFirst({
      where: {
        id: documentId,
        business: { seller: { userId } },
      },
      select: {
        id: true,
        name: true,
        type: true,
        originalFilename: true,
        mimeType: true,
        fileSize: true,
        version: true,
        status: true,
        reason: true,
        reviewedBy: true,
        reviewerName: true,
        reviewedAt: true,
        submittedAt: true,
        createdAt: true,
        submissionId: true,
      },
    });
    if (!document) {
      throw new NotFoundException(
        'Seller verification document was not found.',
      );
    }
    const seller = await this.getSellerContext(userId);
    const requiredTypes = new Set(
      documentRequirements(seller)
        .filter((item) => item.required)
        .map((item) => item.type),
    );
    return documentResponse(document, requiredTypes);
  }

  async getSellerDocumentStream(userId: string, documentId: string) {
    const document = await this.prisma.businessDocument.findFirst({
      where: {
        id: documentId,
        business: { seller: { userId } },
      },
      select: {
        fileUrl: true,
        mimeType: true,
        originalFilename: true,
        name: true,
      },
    });
    if (!document) {
      throw new NotFoundException(
        'Seller verification document was not found.',
      );
    }
    if (!document.mimeType) {
      throw new NotFoundException(
        'The legacy document must be uploaded again.',
      );
    }
    const stream = await this.documentStorage.stream(document.fileUrl);
    return {
      stream,
      name: document.originalFilename ?? document.name,
      mimeType: document.mimeType,
    };
  }

  async listAdminSubmissions() {
    const submissions = await this.prisma.sellerVerificationSubmission.findMany(
      {
        include: {
          seller: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  phone: true,
                  status: true,
                },
              },
              businesses: {
                orderBy: { createdAt: 'asc' },
                take: 1,
                include: {
                  documents: {
                    orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
                  },
                },
              },
            },
          },
          reviewer: { select: { id: true, name: true } },
          documents: {
            orderBy: [{ type: 'asc' }, { version: 'desc' }],
          },
        },
        orderBy: { submittedAt: 'desc' },
      },
    );

    return submissions.map((submission) => {
      const business = submission.seller.businesses[0];
      const requiredTypes = new Set(submission.requiredDocumentTypes);
      return {
        id: submission.id,
        status: publicStatus(submission.status),
        reason: submission.reason,
        submittedAt: submission.submittedAt.toISOString(),
        reviewedAt: submission.reviewedAt?.toISOString() ?? null,
        reviewer: submission.reviewer?.name ?? null,
        seller: {
          id: submission.seller.user.id,
          name: submission.seller.user.name,
          email: submission.seller.user.email,
          phone: submission.seller.user.phone,
          accountStatus: submission.seller.user.status.toLowerCase(),
          sellerType: submission.seller.sellerType,
          selectedProductTypes: submission.seller.selectedProductTypes,
          selectedHealthTypes: submission.seller.selectedHealthTypes,
        },
        business: business
          ? {
              id: business.id,
              name: business.name,
            }
          : null,
        requirements: submission.requiredDocumentTypes.map((type) => ({
          type,
          label: DOCUMENT_LABELS[type] ?? type,
          multiple: MULTIPLE_DOCUMENT_TYPES.has(type),
        })),
        documents: (business?.documents ?? []).map((document) =>
          documentResponse(document, requiredTypes),
        ),
      };
    });
  }

  async getAdminDocumentMetadata(documentId: string) {
    const document = await this.prisma.businessDocument.findUnique({
      where: { id: documentId },
      select: {
        id: true,
        name: true,
        type: true,
        originalFilename: true,
        mimeType: true,
        fileSize: true,
        version: true,
        status: true,
        reason: true,
        reviewedBy: true,
        reviewerName: true,
        reviewedAt: true,
        submittedAt: true,
        createdAt: true,
        submissionId: true,
        submission: { select: { requiredDocumentTypes: true } },
      },
    });
    if (!document) {
      throw new NotFoundException(
        'Seller verification document was not found.',
      );
    }
    return documentResponse(
      document,
      new Set(document.submission?.requiredDocumentTypes ?? []),
    );
  }

  async getAdminDocumentStream(documentId: string, sellerId?: string) {
    const document = await this.prisma.businessDocument.findUnique({
      where: {
        id: documentId,
        ...(sellerId ? { business: { seller: { userId: sellerId } } } : {}),
      },
      select: {
        fileUrl: true,
        mimeType: true,
        originalFilename: true,
        name: true,
      },
    });
    if (!document) {
      throw new NotFoundException(
        'Seller verification document was not found.',
      );
    }
    if (!document.mimeType) {
      throw new NotFoundException(
        'The legacy document must be uploaded again.',
      );
    }
    const stream = await this.documentStorage.stream(document.fileUrl);
    return {
      stream,
      name: document.originalFilename ?? document.name,
      mimeType: document.mimeType,
    };
  }

  async reviewDocument(
    documentId: string,
    input: VerificationReviewDto,
    actor: { id: string; name: string },
  ) {
    const nextStatus = this.toReviewStatus(input.status);
    const reason = input.reason?.trim() ?? '';
    if (nextStatus !== VerificationStatus.APPROVED && !reason) {
      throw new BadRequestException(
        'A meaningful reason is required when rejecting a document or requesting changes.',
      );
    }
    return this.prisma.$transaction(async (tx) => {
      const document = await tx.businessDocument.findUnique({
        where: { id: documentId },
        select: {
          id: true,
          status: true,
          submissionId: true,
          business: {
            select: { seller: { select: { id: true, userId: true } } },
          },
        },
      });
      if (!document?.submissionId) {
        throw new NotFoundException(
          'A submitted verification document was not found.',
        );
      }
      if (
        document.status !== VerificationStatus.PENDING ||
        !document.submissionId
      ) {
        throw new ConflictException('Only pending documents can be reviewed.');
      }
      const submission = await tx.sellerVerificationSubmission.findUnique({
        where: { id: document.submissionId },
        select: { id: true, status: true },
      });
      if (!submission || submission.status !== VerificationStatus.PENDING) {
        throw new ConflictException(
          'This verification submission is no longer awaiting review.',
        );
      }
      const reviewedAt = new Date();
      const updatedDocument = await tx.businessDocument.updateMany({
        where: {
          id: document.id,
          submissionId: submission.id,
          status: VerificationStatus.PENDING,
        },
        data: {
          status: nextStatus,
          reason: reason || null,
          reviewedBy: actor.id,
          reviewerName: actor.name,
          reviewedAt,
        },
      });
      if (updatedDocument.count !== 1) {
        throw new ConflictException('Only pending documents can be reviewed.');
      }
      if (
        nextStatus === VerificationStatus.REJECTED ||
        nextStatus === VerificationStatus.CHANGES_REQUESTED
      ) {
        const updatedSubmission =
          await tx.sellerVerificationSubmission.updateMany({
            where: {
              id: submission.id,
              status: VerificationStatus.PENDING,
            },
            data: {
              status: VerificationStatus.CHANGES_REQUESTED,
              reason,
              reviewedBy: actor.id,
              reviewedAt,
            },
          });
        if (updatedSubmission.count !== 1) {
          throw new ConflictException(
            'This verification submission is no longer awaiting review.',
          );
        }
        await tx.sellerProfile.update({
          where: { id: document.business.seller.id },
          data: {
            verificationStatus: VerificationStatus.CHANGES_REQUESTED,
            statusReason: reason,
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: `Seller document ${input.status}`,
          record: document.business.seller.userId,
          details: JSON.stringify({
            documentId: document.id,
            submissionId: submission.id,
            reason,
          }),
        },
      });
      return {
        documentId,
        status: input.status,
        reviewedAt: reviewedAt.toISOString(),
      };
    });
  }

  async reviewSubmission(
    submissionId: string,
    input: VerificationReviewDto,
    actor: { id: string; name: string },
  ) {
    const nextStatus = this.toReviewStatus(input.status);
    const reason = input.reason?.trim() ?? '';
    if (nextStatus !== VerificationStatus.APPROVED && !reason) {
      throw new BadRequestException(
        'A meaningful reason is required for rejection or requested changes.',
      );
    }
    return this.prisma.$transaction(async (tx) => {
      const submission = await tx.sellerVerificationSubmission.findUnique({
        where: { id: submissionId },
        include: {
          seller: {
            select: {
              id: true,
              userId: true,
              verificationStatus: true,
              user: { select: { status: true } },
            },
          },
        },
      });
      if (!submission) {
        throw new NotFoundException('Verification submission was not found.');
      }
      if (submission.status !== VerificationStatus.PENDING) {
        throw new ConflictException(
          'This verification submission has already been reviewed.',
        );
      }
      if (
        nextStatus === VerificationStatus.APPROVED &&
        submission.seller.user.status !== UserStatus.ACTIVE
      ) {
        throw new ConflictException(
          'A suspended or inactive seller cannot be approved.',
        );
      }
      if (nextStatus === VerificationStatus.APPROVED) {
        const latestDocuments = await tx.businessDocument.findMany({
          where: {
            business: { sellerId: submission.seller.id },
            type: { in: submission.requiredDocumentTypes },
          },
          orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
          select: { type: true, status: true, submissionId: true },
        });
        const latestByType = new Map<
          string,
          (typeof latestDocuments)[number]
        >();
        for (const document of latestDocuments) {
          if (!latestByType.has(document.type)) {
            latestByType.set(document.type, document);
          }
        }
        const missing = submission.requiredDocumentTypes.filter((type) => {
          if (MULTIPLE_DOCUMENT_TYPES.has(type)) {
            const submittedDocuments = latestDocuments.filter(
              (document) =>
                document.type === type &&
                document.submissionId === submission.id,
            );
            const documentsToApprove = submittedDocuments.length
              ? submittedDocuments
              : latestDocuments.filter(
                  (document) =>
                    document.type === type &&
                    document.status === VerificationStatus.APPROVED,
                );
            return (
              !documentsToApprove.length ||
              documentsToApprove.some(
                (document) => document.status !== VerificationStatus.APPROVED,
              )
            );
          }
          return latestByType.get(type)?.status !== VerificationStatus.APPROVED;
        });
        if (missing.length) {
          throw new BadRequestException(
            `Approve every current required document first: ${missing.map((type) => DOCUMENT_LABELS[type] ?? type).join(', ')}.`,
          );
        }
      }

      const reviewedAt = new Date();
      await tx.businessDocument.updateMany({
        where: {
          submissionId: submission.id,
          status: VerificationStatus.PENDING,
        },
        data: {
          status: nextStatus,
          reason: reason || null,
          reviewedBy: actor.id,
          reviewerName: actor.name,
          reviewedAt,
        },
      });
      const updatedSubmission =
        await tx.sellerVerificationSubmission.updateMany({
          where: {
            id: submission.id,
            status: VerificationStatus.PENDING,
          },
          data: {
            status: nextStatus,
            reason: reason || null,
            reviewedBy: actor.id,
            reviewedAt,
          },
        });
      if (updatedSubmission.count !== 1) {
        throw new ConflictException(
          'This verification submission has already been reviewed.',
        );
      }
      await tx.sellerProfile.update({
        where: { id: submission.seller.id },
        data: {
          verificationStatus: nextStatus,
          statusReason: reason || null,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: `Seller verification ${input.status}`,
          record: submission.seller.userId,
          details: JSON.stringify({ submissionId, reason }),
        },
      });
      return {
        submissionId,
        status: publicStatus(nextStatus),
        reviewedAt: reviewedAt.toISOString(),
        reviewer: actor.name,
      };
    });
  }

  private async getSellerContext(userId: string) {
    const seller = await this.prisma.sellerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            status: true,
          },
        },
        businesses: {
          orderBy: { createdAt: 'asc' },
          take: 1,
          include: {
            documents: {
              orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
            },
          },
        },
        verificationSubmissions: {
          orderBy: { submittedAt: 'desc' },
          include: {
            reviewer: { select: { name: true } },
            documents: {
              orderBy: [{ type: 'asc' }, { version: 'desc' }],
            },
          },
        },
      },
    });
    if (!seller) {
      throw new NotFoundException('Seller account was not found.');
    }
    return seller;
  }

  private toReviewStatus(status: VerificationReviewDto['status']) {
    if (status === 'approved') return VerificationStatus.APPROVED;
    if (status === 'rejected') return VerificationStatus.REJECTED;
    return VerificationStatus.CHANGES_REQUESTED;
  }
}
