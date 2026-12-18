import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserStatus, VerificationStatus } from '@prisma/client';
import { createReadStream } from 'node:fs';
import type { AuthUser } from './auth/auth-user.interface';
import {
  UpdateAdminCustomerStatusDto,
  UpdateAdminSellerStatusDto,
} from './dto/admin-management.dto';
import { PrismaService } from '../database/prisma.service';

const CUSTOMER_SUSPENSION_REASONS = [
  'Fake orders',
  'Payment fraud',
  'Abusive behaviour',
  'Too many returns',
  'Other',
];
const SELLER_ACTION_REASONS = [
  'Invalid documents',
  'Fake products',
  'Poor quality',
  'Late or missing deliveries',
  'Fraud',
  'Customer complaints',
  'Other',
];

function parseAuditDetails(details: string | null): {
  reason: string;
  notes: string;
} {
  if (!details) return { reason: '', notes: '' };
  try {
    const parsed: unknown = JSON.parse(details);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'reason' in parsed &&
      'notes' in parsed &&
      typeof parsed.reason === 'string' &&
      typeof parsed.notes === 'string'
    ) {
      return { reason: parsed.reason, notes: parsed.notes };
    }
  } catch {
    return { reason: details, notes: '' };
  }
  return { reason: details, notes: '' };
}

function formatStatus(status: string): string {
  return status === 'DRAFT' ? 'not_submitted' : status.toLowerCase();
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listCustomers() {
    const customers = await this.prisma.user.findMany({
      where: { roles: { some: { role: { name: 'CUSTOMER' } } } },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        customerProfile: {
          select: { _count: { select: { orders: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    const customerIds = customers.map((customer) => customer.id);
    const auditLogs = customerIds.length
      ? await this.prisma.auditLog.findMany({
          where: {
            record: { in: customerIds },
            action: { in: ['Customer suspended', 'Customer reactivated'] },
          },
          select: {
            action: true,
            record: true,
            details: true,
            createdAt: true,
            actor: { select: { name: true } },
          },
          orderBy: { createdAt: 'desc' },
        })
      : [];
    const latestAuditByCustomer = new Map<string, (typeof auditLogs)[number]>();
    for (const log of auditLogs) {
      if (!latestAuditByCustomer.has(log.record)) {
        latestAuditByCustomer.set(log.record, log);
      }
    }

    return customers.map((customer) => {
      const latestAudit = latestAuditByCustomer.get(customer.id);
      const auditDetails = parseAuditDetails(latestAudit?.details ?? null);
      return {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        mobile: customer.phone ?? '',
        status: customer.status.toLowerCase(),
        registeredAt: customer.createdAt.toISOString(),
        orders: customer.customerProfile?._count.orders ?? 0,
        suspension:
          customer.status === UserStatus.SUSPENDED &&
          latestAudit?.action === 'Customer suspended'
            ? {
                ...auditDetails,
                admin: latestAudit.actor.name,
                date: latestAudit.createdAt.toISOString(),
              }
            : null,
      };
    });
  }

  async updateCustomerStatus(
    customerId: string,
    input: UpdateAdminCustomerStatusDto,
    actor: AuthUser,
  ) {
    if (input.status === 'suspended') {
      this.assertReason(input.reason, input.notes, CUSTOMER_SUSPENSION_REASONS);
    }

    await this.prisma.$transaction(async (tx) => {
      const customer = await tx.user.findFirst({
        where: {
          id: customerId,
          roles: { some: { role: { name: 'CUSTOMER' } } },
        },
        select: { id: true },
      });
      if (!customer) throw new NotFoundException('Customer account not found.');

      await tx.user.update({
        where: { id: customer.id },
        data: {
          status:
            input.status === 'suspended'
              ? UserStatus.SUSPENDED
              : UserStatus.ACTIVE,
        },
      });
      if (input.status === 'suspended') {
        await tx.refreshToken.updateMany({
          where: { userId: customer.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action:
            input.status === 'suspended'
              ? 'Customer suspended'
              : 'Customer reactivated',
          record: customer.id,
          details: JSON.stringify({
            reason: input.reason ?? '',
            notes: input.notes?.trim() ?? '',
          }),
        },
      });
    });
    return { customerId, status: input.status };
  }

  async listSellers() {
    const sellers = await this.prisma.sellerProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            status: true,
            createdAt: true,
          },
        },
        businesses: {
          select: {
            id: true,
            name: true,
            description: true,
            createdAt: true,
            documents: { select: { id: true, name: true, type: true, status: true, reason: true, createdAt: true } },
            _count: { select: { products: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        sellerOrders: { select: { id: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    const sellerIds = sellers.map((seller) => seller.user.id);
    const auditLogs = sellerIds.length
      ? await this.prisma.auditLog.findMany({
          where: {
            record: { in: sellerIds },
            action: {
              in: [
                'Seller approved',
                'Seller rejected',
                'Seller suspended',
                'Seller reactivated',
              ],
            },
          },
          select: {
            action: true,
            record: true,
            details: true,
            createdAt: true,
            actor: { select: { name: true } },
          },
          orderBy: { createdAt: 'desc' },
        })
      : [];
    const auditsBySeller = new Map<string, (typeof auditLogs)[number][]>();
    for (const log of auditLogs) {
      const sellerHistory = auditsBySeller.get(log.record) ?? [];
      sellerHistory.push(log);
      auditsBySeller.set(log.record, sellerHistory);
    }

    return sellers.map((seller) => {
      const business = seller.businesses[0];
      const actionHistory = (auditsBySeller.get(seller.user.id) ?? []).map(
        (log) => {
          const details = parseAuditDetails(log.details);
          return {
            action: log.action.replace('Seller ', ''),
            admin: log.actor.name,
            date: log.createdAt.toISOString(),
            reason: details.reason,
            notes: details.notes,
          };
        },
      );
      const latestStatusAction = actionHistory.find((item) =>
        ['rejected', 'suspended'].includes(item.action),
      );
      const status =
        seller.user.status === UserStatus.SUSPENDED
          ? 'suspended'
          : formatStatus(seller.verificationStatus);
      const currentStatusReason =
        status === 'rejected' || status === 'suspended'
          ? latestStatusAction
          : undefined;

      return {
        id: seller.user.id,
        sellerId: seller.user.id,
        name: seller.user.name,
        sellerName: seller.user.name,
        email: seller.user.email,
        phoneNumber: seller.user.phone ?? '',
        sellerType: seller.sellerType ?? '',
        type: seller.sellerType ?? '',
        businessName: business?.name ?? seller.user.name,
        businessAddress: '',
        description: business?.description ?? '',
        selectedProductTypes: seller.selectedProductTypes,
        selectedHealthTypes: seller.selectedHealthTypes,
        conditionalIds: seller.conditionalIds,
        gstStatus: seller.gstStatus,
        gstNumber: seller.gstNumber,
        gstEligibilityConfirmed: seller.gstEligibilityConfirmed,
        healthBusinessType: seller.healthBusinessType,
        documents: business?.documents?.map((document) => ({
          id: document.id,
          documentName: document.name,
          label: document.name,
          type: document.type,
          status: document.status.toLowerCase(),
          adminRemarks: document.reason ?? '',
          uploadedAt: document.createdAt.toISOString(),
          required: true,
          files: [{ name: document.name }],
        })) ?? [],
        status,
        statusReason: currentStatusReason
          ? {
              reason: currentStatusReason.reason,
              notes: currentStatusReason.notes,
              admin: currentStatusReason.admin,
              date: currentStatusReason.date,
            }
          : status === 'rejected' && seller.statusReason
            ? {
                reason: seller.statusReason,
                notes: '',
                admin: '',
                date: seller.updatedAt.toISOString(),
              }
            : null,
        reviewReason: seller.statusReason ?? '',
        actionHistory,
        submittedAt: seller.createdAt.toISOString(),
        joinedAt: seller.createdAt.toISOString(),
        productCount: seller.businesses.reduce(
          (count, item) => count + item._count.products,
          0,
        ),
        orders: seller.sellerOrders.length,
        rating: null,
        complaints: [],
      };
    });
  }

  async getSellerDocument(sellerId: string, documentId: string) {
    const document = await this.prisma.businessDocument.findFirst({
      where: { id: documentId, business: { seller: { userId: sellerId } } },
      select: { fileUrl: true, name: true, type: true },
    });
    if (!document) throw new NotFoundException('Seller verification document was not found.');
    const mime = document.fileUrl.endsWith('.pdf') ? 'application/pdf' : document.fileUrl.endsWith('.png') ? 'image/png' : 'image/jpeg';
    return { stream: createReadStream(document.fileUrl), name: document.name, mime };
  }

  async updateSellerStatus(
    sellerId: string,
    input: UpdateAdminSellerStatusDto,
    actor: AuthUser,
  ) {
    if (input.action === 'reject' || input.action === 'suspend') {
      this.assertReason(input.reason, input.notes, SELLER_ACTION_REASONS);
    }

    await this.prisma.$transaction(async (tx) => {
      const seller = await tx.sellerProfile.findFirst({
        where: {
          userId: sellerId,
          user: { roles: { some: { role: { name: 'SELLER' } } } },
        },
        select: {
          userId: true,
          sellerType: true,
          selectedProductTypes: true,
          conditionalIds: true,
          gstStatus: true,
          healthBusinessType: true,
          businesses: { select: { id: true, documents: { select: { type: true } } } },
        },
      });
      if (!seller) throw new NotFoundException('Seller account not found.');

      if (input.action === 'approve') {
        const requiredTypes = new Set(['pan', 'photo_id', 'address_proof', 'bank_proof']);
        requiredTypes.add(seller.gstStatus === 'gst_registered' ? 'gst_registration' : 'gst_enrolment');
        if (seller.selectedProductTypes.includes('food')) requiredTypes.add('fssai');
        if (seller.conditionalIds.includes('electronics_bis')) requiredTypes.add('bis_certificate');
        if (seller.conditionalIds.includes('electronics_brand_authorisation')) requiredTypes.add('brand_authorisation');
        if (seller.conditionalIds.includes('beauty_manufacturing')) requiredTypes.add('cosmetics_manufacturing_licence');
        if (seller.conditionalIds.includes('beauty_import')) requiredTypes.add('cosmetics_import_registration');
        const sellerConditions: Record<string, string> = {
          shop_permission: 'shop_permission',
          registrant_authorisation: 'letter_of_authority',
          manufacturing_licence: 'manufacturing_licence',
          import_export: 'importer_exporter_code',
        };
        for (const [conditionId, documentType] of Object.entries(sellerConditions)) {
          if (seller.conditionalIds.includes(conditionId)) requiredTypes.add(documentType);
        }
        if (seller.selectedProductTypes.includes('healthcare') && seller.healthBusinessType === 'medical_shop') {
          requiredTypes.add('retail_drug_licence');
          requiredTypes.add('registered_pharmacist_certificate');
        }
        const providedTypes = new Set(seller.businesses.flatMap((business) => business.documents.map((document) => document.type)));
        const missing = [...requiredTypes].filter((documentType) => !providedTypes.has(documentType));
        if (missing.length) throw new BadRequestException(`Cannot approve this seller until required verification documents are received: ${missing.join(', ')}.`);
      }

      if (input.action === 'suspend' || input.action === 'reactivate') {
        await tx.user.update({
          where: { id: seller.userId },
          data: {
            status:
              input.action === 'suspend'
                ? UserStatus.SUSPENDED
                : UserStatus.ACTIVE,
          },
        });
        if (input.action === 'suspend') {
          await tx.refreshToken.updateMany({
            where: { userId: seller.userId, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }
      } else {
        await tx.sellerProfile.update({
          where: { userId: seller.userId },
          data: {
            verificationStatus:
              input.action === 'approve'
                ? VerificationStatus.APPROVED
                : VerificationStatus.REJECTED,
            statusReason:
              input.action === 'reject' ? (input.reason?.trim() ?? '') : null,
          },
        });
        await tx.business.updateMany({
          where: { seller: { userId: seller.userId } },
          data: { status: input.action === 'approve' ? 'ACTIVE' : 'INACTIVE' },
        });
        await tx.businessDocument.updateMany({
          where: { business: { seller: { userId: seller.userId } } },
          data: {
            status: input.action === 'approve' ? VerificationStatus.APPROVED : VerificationStatus.REJECTED,
            reason: input.action === 'reject' ? (input.reason?.trim() ?? null) : null,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: `Seller ${input.action === 'approve' ? 'approved' : input.action === 'reject' ? 'rejected' : input.action === 'suspend' ? 'suspended' : 'reactivated'}`,
          record: seller.userId,
          details: JSON.stringify({
            reason: input.reason ?? '',
            notes: input.notes?.trim() ?? '',
          }),
        },
      });
    });
    return { sellerId, action: input.action };
  }

  private assertReason(
    reason: string | undefined,
    notes: string | undefined,
    allowedReasons: string[],
  ): void {
    if (!reason || !allowedReasons.includes(reason)) {
      throw new BadRequestException('Choose a valid reason for this action.');
    }
    if (reason === 'Other' && !notes?.trim()) {
      throw new BadRequestException('Add notes when the reason is Other.');
    }
  }
}
