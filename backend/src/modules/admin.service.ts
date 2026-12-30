import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BusinessActivationStatus,
  BusinessStatus,
  EliteMembershipStatus,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import type { AuthUser } from './auth/auth-user.interface';
import { createReadStream } from 'node:fs';
import {
  BusinessActivationReviewDto,
} from './dto/business-activation-review.dto';
import {
  UpdateAdminCustomerStatusDto,
  UpdateAdminSellerStatusDto,
  UpdateAdminSellerDocumentDto,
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

function requiredSellerDocumentTypes(
  gstStatus: string | null,
  conditionalIds: string[],
): Set<string> {
  const requiredTypes = new Set([
    'pan',
    'photo_id',
    'address_proof',
    'bank_proof',
  ]);
  if (gstStatus === 'gst_registered') requiredTypes.add('gst_registration');
  if (gstStatus === 'gst_enrolment') requiredTypes.add('gst_enrolment');
  const conditionalDocumentTypes: Record<string, string> = {
    food_fssai: 'fssai',
    food_manufacturing: 'food_manufacturing_licence',
    food_supplier_invoices: 'food_supplier_invoices',
    food_premises_permission: 'food_premises_permission',
    electronics_import: 'electronics_import_compliance',
    beauty_supplier_evidence: 'beauty_supplier_evidence',
    beauty_brand_authorisation: 'brand_authorisation',
    general_supplier_invoices: 'general_supplier_invoices',
    general_brand_authorisation: 'brand_authorisation',
    general_safety_certification: 'product_safety_certification',
    health_medical_device: 'medical_device_sale_registration',
    health_cosmetics: 'health_cosmetics_compliance',
    health_food: 'fssai',
    health_other_regulated: 'health_product_compliance',
    shop_permission: 'shop_permission',
    registrant_authorisation: 'letter_of_authority',
    manufacturing_licence: 'manufacturing_licence',
    import_export: 'importer_exporter_code',
    electronics_bis: 'bis_certificate',
    electronics_brand_authorisation: 'brand_authorisation',
    beauty_manufacturing: 'cosmetics_manufacturing_licence',
    beauty_import: 'cosmetics_import_registration',
  };
  for (const conditionId of conditionalIds) {
    const documentType = conditionalDocumentTypes[conditionId];
    if (documentType) requiredTypes.add(documentType);
  }
  return requiredTypes;
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 29);
    const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

    const [
      totalCustomers,
      registeredSellers,
      verifiedSellers,
      pendingSellerApplications,
      totalProducts,
      pendingProducts,
      totalOrders,
      pendingSupportTickets,
      revenueRows,
      salesTrendRows,
      monthlySalesRows,
      customerGrowthRows,
      monthlyCustomerGrowthRows,
      orderStatusRows,
      categoryRows,
      recentOrders,
      pendingSellers,
      recentComplaints,
      activeProducts, pendingOrders, pendingPayments, recentAuditLogs,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { roles: { some: { role: { name: 'CUSTOMER' } } } },
      }),
      this.prisma.sellerProfile.count(),
      this.prisma.sellerProfile.count({
        where: { verificationStatus: VerificationStatus.APPROVED },
      }),
      this.prisma.sellerProfile.count({
        where: {
          verificationStatus: {
            in: [VerificationStatus.PENDING, VerificationStatus.CHANGES_REQUESTED],
          },
        },
      }),
      this.prisma.product.count(),
      this.prisma.product.count({ where: { status: 'PENDING' } }),
      this.prisma.order.count(),
      this.prisma.complaint.count({
        where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
      }),
      this.prisma.$queryRaw<Array<{ total: number }>>`
        SELECT COALESCE(SUM(GREATEST(payment."amount" - COALESCE(refund.total, 0), 0)), 0)::float8 AS total
        FROM "Payment" payment
        LEFT JOIN (
          SELECT "paymentId", SUM("amount") AS total
          FROM "Refund"
          GROUP BY "paymentId"
        ) refund ON refund."paymentId" = payment.id
        WHERE payment."status"::text IN ('PAID', 'PARTIALLY_REFUNDED')
      `,
      this.prisma.$queryRaw<Array<{ period: Date; amount: number }>>`
        SELECT date_trunc('day', payment."createdAt") AS period,
          COALESCE(SUM(GREATEST(payment."amount" - COALESCE(refund.total, 0), 0)), 0)::float8 AS amount
        FROM "Payment" payment
        LEFT JOIN (
          SELECT "paymentId", SUM("amount") AS total
          FROM "Refund"
          GROUP BY "paymentId"
        ) refund ON refund."paymentId" = payment.id
        WHERE payment."status"::text IN ('PAID', 'PARTIALLY_REFUNDED')
          AND payment."createdAt" >= ${thirtyDaysAgo}
        GROUP BY 1
        ORDER BY 1
      `,
      this.prisma.$queryRaw<Array<{ period: Date; amount: number }>>`
        SELECT date_trunc('month', payment."createdAt") AS period,
          COALESCE(SUM(GREATEST(payment."amount" - COALESCE(refund.total, 0), 0)), 0)::float8 AS amount
        FROM "Payment" payment
        LEFT JOIN (
          SELECT "paymentId", SUM("amount") AS total
          FROM "Refund"
          GROUP BY "paymentId"
        ) refund ON refund."paymentId" = payment.id
        WHERE payment."status"::text IN ('PAID', 'PARTIALLY_REFUNDED')
          AND payment."createdAt" >= ${sixMonthsAgo}
        GROUP BY 1
        ORDER BY 1
      `,
      this.prisma.$queryRaw<Array<{ period: Date; count: number }>>`
        SELECT date_trunc('day', customer."createdAt") AS period,
          COUNT(DISTINCT customer.id)::int AS count
        FROM "User" customer
        INNER JOIN "UserRole" user_role ON user_role."userId" = customer.id
        INNER JOIN "Role" role ON role.id = user_role."roleId"
        WHERE role.name = 'CUSTOMER' AND customer."createdAt" >= ${thirtyDaysAgo}
        GROUP BY 1
        ORDER BY 1
      `,
      this.prisma.$queryRaw<Array<{ period: Date; count: number }>>`
        SELECT date_trunc('month', customer."createdAt") AS period,
          COUNT(DISTINCT customer.id)::int AS count
        FROM "User" customer
        INNER JOIN "UserRole" user_role ON user_role."userId" = customer.id
        INNER JOIN "Role" role ON role.id = user_role."roleId"
        WHERE role.name = 'CUSTOMER' AND customer."createdAt" >= ${sixMonthsAgo}
        GROUP BY 1
        ORDER BY 1
      `,
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.$queryRaw<Array<{ id: string; name: string; products: number; sales: number }>>`
        SELECT category.id, category.name,
          COUNT(DISTINCT product.id)::int AS products,
          COALESCE(SUM(CASE WHEN paid_order.id IS NOT NULL THEN item."lineTotal" ELSE 0 END), 0)::float8 AS sales
        FROM "Category" category
        LEFT JOIN "Product" product ON product."categoryId" = category.id
        LEFT JOIN "OrderItem" item ON item."productId" = product.id
        LEFT JOIN "Order" paid_order ON paid_order.id = item."orderId"
          AND paid_order."paymentStatus"::text IN ('PAID', 'PARTIALLY_REFUNDED')
        WHERE category.active = true
        GROUP BY category.id, category.name
        ORDER BY sales DESC, products DESC, category.name ASC
        LIMIT 8
      `,
      this.prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          total: true,
          createdAt: true,
          customer: { select: { user: { select: { name: true } } } },
          sellerOrders: {
            take: 1,
            select: { seller: { select: { user: { select: { name: true } } } } },
          },
        },
      }),
      this.prisma.sellerProfile.findMany({
        where: {
          verificationStatus: {
            in: [VerificationStatus.PENDING, VerificationStatus.CHANGES_REQUESTED],
          },
        },
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          userId: true,
          verificationStatus: true,
          createdAt: true,
          user: { select: { name: true } },
          businesses: { take: 1, select: { name: true } },
        },
      }),
      this.prisma.complaint.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, subject: true, status: true, createdAt: true },
      }),
      this.prisma.product.count({
        where: { status: ProductStatus.APPROVED },
      }),
      this.prisma.order.count({
        where: {
          status: {
            in: [OrderStatus.PLACED, OrderStatus.CONFIRMED, OrderStatus.PROCESSING],
          },
        },
      }),
      this.prisma.payment.count({
        where: { status: PaymentStatus.PENDING },
      }),
      this.prisma.auditLog.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          action: true,
          record: true,
          details: true,
          createdAt: true,
          actor: { select: { name: true } },
        },
      }),
    ]);

    const revenue = revenueRows[0]?.total ?? 0;
    const formatTrendRows = <T extends { period: Date; [key: string]: Date | number }>(
      rows: T[],
      valueKey: keyof T,
    ) => rows.map((row) => ({
      period: row.period.toISOString(),
      value: row[valueKey],
    }));

    const mappedRecentOrders = recentOrders.map((order) => ({
      id: order.orderNumber,
      customer: order.customer.user.name,
      seller: order.sellerOrders[0]?.seller.user.name ?? 'Not assigned',
      status: order.status.toLowerCase().replaceAll('_', ' '),
      paymentStatus: order.paymentStatus.toLowerCase().replaceAll('_', ' '),
      date: order.createdAt.toISOString(),
      total: Number(order.total),
    }));
    const mappedPendingSellers = pendingSellers.map((seller) => ({
      id: seller.userId,
      businessName: seller.businesses[0]?.name || seller.user.name,
      status: formatStatus(seller.verificationStatus),
      joinedAt: seller.createdAt.toISOString(),
    }));

    return {
      totalCustomers, totalSellers: registeredSellers, activeProducts, totalOrders,
      pendingOrders, pendingPayments, revenue, pendingSellerCount: pendingSellerApplications,
      recentActivities: recentAuditLogs.map((log) => ({
        id: log.id,
        admin: log.actor.name,
        action: log.action,
        record: log.record,
        details: log.details,
        date: log.createdAt.toISOString(),
      })),
      stats: [
        ['Total Customers', totalCustomers],
        ['Registered Sellers', registeredSellers],
        ['Verified Sellers', verifiedSellers],
        ['Pending Seller Applications', pendingSellerApplications],
        ['Total Products', totalProducts],
        ['Total Orders', totalOrders],
        ['Total Marketplace Revenue', revenue],
        ['Pending Support Tickets', pendingSupportTickets],
        ['Pending Products', pendingProducts],
      ],
      salesTrend: formatTrendRows(salesTrendRows, 'amount'),
      monthlySales: formatTrendRows(monthlySalesRows, 'amount').map((item) => ({
        month: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(new Date(item.period)),
        amount: item.value,
      })),
      customerGrowth: formatTrendRows(customerGrowthRows, 'count'),
      monthlyCustomerGrowth: formatTrendRows(monthlyCustomerGrowthRows, 'count').map((item) => ({
        month: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(new Date(item.period)),
        count: item.value,
      })),
      orderStatistics: orderStatusRows.map((row) => ({
        status: row.status.toLowerCase().replaceAll('_', ' '),
        count: row._count._all,
      })),
      categoryPerformance: categoryRows.map((row) => ({
        id: row.id,
        name: row.name,
        products: row.products,
        sales: row.sales,
      })),
      recentOrders: mappedRecentOrders,
      recentSellers: mappedPendingSellers,
      pendingSellers: mappedPendingSellers,
      recentComplaints: recentComplaints.map((complaint) => ({
        id: complaint.id,
        subject: complaint.subject,
        status: complaint.status.toLowerCase().replaceAll('_', ' '),
        date: complaint.createdAt.toISOString(),
      })),
      revenueNote: 'Net recorded successful payments after recorded refunds; platform commissions are not modeled.',
    };
  }

  async listAuditLogs() {
    const logs = await this.prisma.auditLog.findMany({
      take: 200,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        action: true,
        record: true,
        details: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
    });
    return logs.map((log) => ({
      id: log.id,
      admin: log.actor.name,
      action: log.action,
      record: log.record,
      details: log.details ?? '',
      date: log.createdAt.toISOString(),
    }));
  }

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
          select: {
            shoppingMode: true,
            eliteMembershipStatus: true,
            eliteActivatedAt: true,
            _count: { select: { orders: true } },
          },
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
        shoppingMode: customer.customerProfile?.shoppingMode ?? 'EVERYDAY',
        eliteMembershipStatus:
          customer.customerProfile?.eliteMembershipStatus ?? 'NOT_ENROLLED',
        eliteActivatedAt:
          customer.customerProfile?.eliteActivatedAt?.toISOString() ?? null,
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

  async updateEliteMembership(
    customerId: string,
    status: 'NOT_ENROLLED' | 'ACTIVE' | 'SUSPENDED',
    actor: AuthUser,
  ) {
    const membershipStatus: Record<
      'NOT_ENROLLED' | 'ACTIVE' | 'SUSPENDED',
      EliteMembershipStatus
    > = {
      NOT_ENROLLED: EliteMembershipStatus.NOT_ENROLLED,
      ACTIVE: EliteMembershipStatus.ACTIVE,
      SUSPENDED: EliteMembershipStatus.SUSPENDED,
    };
    await this.prisma.$transaction(async (tx) => {
      const profile = await tx.customerProfile.findUnique({
        where: { userId: customerId },
        select: { id: true, eliteMembershipStatus: true },
      });
      if (!profile) throw new NotFoundException('Customer account not found.');

      await tx.customerProfile.update({
        where: { id: profile.id },
        data: {
          eliteMembershipStatus: membershipStatus[status],
          eliteActivatedAt: status === 'ACTIVE' ? new Date() : null,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'Customer Elite membership updated',
          record: customerId,
          details: JSON.stringify({
            previousStatus: profile.eliteMembershipStatus,
            status,
          }),
        },
      });
    });
    return { customerId, status };
  }

  async listSellers(includeVerificationDetails = false) {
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
            status: true,
            activationStatus: true,
            activationReviewReason: true,
            activationRequestedAt: true,
            activationReviewedAt: true,
            activationReviewer: { select: { name: true } },
            addressLine: true,
            area: true,
            city: true,
            state: true,
            postalCode: true,
            createdAt: true,
            documents: {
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
                submissionId: true,
                createdAt: true,
              },
            },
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
        businessAddress: business
          ? [
              business.addressLine,
              business.area,
              business.city,
              business.state,
              business.postalCode,
            ]
              .filter(Boolean)
              .join(', ')
          : '',
        description: business?.description ?? '',
        selectedProductTypes: seller.selectedProductTypes,
        selectedSubcategories: seller.selectedSubcategories,
        signatureStatus: seller.signatureStatus,
        agreementVersion: seller.agreementVersion,
        agreementAcceptedAt: seller.agreementAcceptedAt?.toISOString() ?? null,
        signatureReference: seller.signatureReference,
        ...(includeVerificationDetails ? { signatureData: seller.signatureData } : {}),
        signatureCapturedAt: seller.signatureCapturedAt?.toISOString() ?? null,
        selectedHealthTypes: seller.selectedHealthTypes,
        conditionalIds: seller.conditionalIds,
        gstStatus: seller.gstStatus,
        ...(includeVerificationDetails ? { gstNumber: seller.gstNumber } : {}),
        gstEligibilityConfirmed: seller.gstEligibilityConfirmed,
        healthBusinessType: seller.healthBusinessType,
        documents: includeVerificationDetails ? business?.documents?.map((document) => ({
          id: document.id,
          documentName: document.name,
          label: document.name,
          type: document.type,
          status: document.status.toLowerCase(),
          adminRemarks: document.reason ?? '',
          originalFilename: document.originalFilename,
          mimeType: document.mimeType,
          fileSize: document.fileSize,
          version: document.version,
          reviewedBy: document.reviewedBy,
          reviewerName: document.reviewerName,
          reviewDate: document.reviewedAt?.toISOString() ?? null,
          submittedAt: document.submittedAt?.toISOString() ?? null,
          submissionId: document.submissionId,
          uploadedAt: document.createdAt.toISOString(),
          required: true,
          files: [{ name: document.name }],
        })) ?? [] : [],
        status,
        sellerAccountStatus: seller.user.status.toLowerCase(),
        sellerVerificationStatus: seller.verificationStatus.toLowerCase(),
        businessStatus: business?.status.toLowerCase() ?? 'not_submitted',
        businessActivationStatus:
          business?.status === BusinessStatus.ACTIVE
            ? 'active'
            : business?.activationStatus.toLowerCase() ?? 'draft',
        businessActivationReason: business?.activationReviewReason ?? null,
        businessActivationRequestedAt:
          business?.activationRequestedAt?.toISOString() ?? null,
        businessActivationReviewedAt:
          business?.activationReviewedAt?.toISOString() ?? null,
        businessActivationReviewer:
          business?.activationReviewer?.name ?? null,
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

  async updateSellerDocument(sellerId: string, documentId: string, input: UpdateAdminSellerDocumentDto, actor: AuthUser) {
    if (input.status !== 'approved' && !input.reason?.trim()) {
      throw new BadRequestException('Provide a correction or rejection reason.');
    }
    const document = await this.prisma.businessDocument.findFirst({
      where: { id: documentId, business: { seller: { userId: sellerId } } },
      select: { id: true, name: true, type: true },
    });
    if (!document) throw new NotFoundException('Seller verification document was not found.');
    await this.prisma.$transaction(async (tx) => {
      await tx.businessDocument.update({
        where: { id: document.id },
        data: {
          status: input.status === 'approved' ? VerificationStatus.APPROVED : input.status === 'rejected' ? VerificationStatus.REJECTED : VerificationStatus.CHANGES_REQUESTED,
          reviewedBy: actor.id,
          reason: input.status === 'approved' ? null : input.reason!.trim(),
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: `Seller document ${input.status}`,
          record: sellerId,
          details: JSON.stringify({ documentId, documentType: document.type, documentName: document.name, reason: input.reason?.trim() ?? '' }),
        },
      });
    });
    return { sellerId, documentId, status: input.status };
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
          signatureStatus: true,
          verificationStatus: true,
          user: { select: { status: true } },
          businesses: {
            select: {
              id: true,
              status: true,
              documents: {
                select: {
                  type: true,
                  status: true,
                  version: true,
                  createdAt: true,
                },
                orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
              },
            },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
      if (!seller) throw new NotFoundException('Seller account not found.');

      if (input.action === 'approve') {
        if (seller.user.status !== UserStatus.ACTIVE) {
          throw new BadRequestException(
            `Seller account status is ${seller.user.status.toLowerCase()}. Restore the account before approving seller eligibility.`,
          );
        }
        if (!seller.businesses.length) {
          throw new BadRequestException(
            'A business profile is required before approving seller eligibility.',
          );
        }
        const requiredTypes = requiredSellerDocumentTypes(
          seller.gstStatus,
          seller.conditionalIds,
        );
        const latestByType = new Map<string, VerificationStatus>();
        for (const document of seller.businesses[0].documents) {
          if (!latestByType.has(document.type)) {
            latestByType.set(document.type, document.status);
          }
        }
        const approvedTypes = new Set(
          [...latestByType]
            .filter(([, status]) => status === VerificationStatus.APPROVED)
            .map(([type]) => type),
        );
        const missing = [...requiredTypes].filter(
          (documentType) => !approvedTypes.has(documentType),
        );
        if (missing.length) {
          throw new BadRequestException(
            `Approve every required verification document first: ${missing.join(', ')}.`,
          );
        }
        if (seller.signatureStatus !== 'VERIFIED') {
          throw new BadRequestException(
            'Seller agreement eSign must be verified by the configured provider before account approval.',
          );
        }
      }

      if (
        input.action === 'suspend' ||
        input.action === 'reactivate'
      ) {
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
        if (input.action === 'reject') {
          await tx.business.updateMany({
            where: { seller: { userId: seller.userId } },
            data: { status: BusinessStatus.INACTIVE },
          });
        }
        if (input.action === 'reject') {
          await tx.businessDocument.updateMany({
            where: {
              business: { seller: { userId: seller.userId } },
              status: { not: VerificationStatus.APPROVED },
            },
            data: {
              status: VerificationStatus.REJECTED,
              reason: input.reason?.trim() ?? null,
            },
          });
        }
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

  async listBusinessActivationRequests() {
    const businesses = await this.prisma.business.findMany({
      where: { activationStatus: BusinessActivationStatus.PENDING },
      orderBy: [{ activationRequestedAt: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        sellerId: true,
        name: true,
        description: true,
        businessType: true,
        ownerName: true,
        subcategory: true,
        yearEstablished: true,
        addressLine: true,
        area: true,
        district: true,
        city: true,
        state: true,
        postalCode: true,
        pickupAddress: true,
        landmark: true,
        ownerPhone: true,
        businessPhone: true,
        businessEmail: true,
        whatsapp: true,
        openingHours: true,
        status: true,
        activationStatus: true,
        activationRequestedAt: true,
        activationReviewReason: true,
        activationReviewedAt: true,
        activationReviewer: { select: { name: true } },
        categories: {
          select: {
            id: true,
            name: true,
            active: true,
            parent: { select: { name: true, active: true } },
          },
          orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
        },
        documents: {
          select: {
            id: true,
            name: true,
            type: true,
            status: true,
            version: true,
            reason: true,
            reviewerName: true,
            reviewedAt: true,
            submittedAt: true,
          },
          orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
        },
        seller: {
          select: {
            verificationStatus: true,
            gstStatus: true,
            conditionalIds: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                status: true,
              },
            },
          },
        },
      },
    });

    return businesses.map((business) => {
      const requiredTypes = requiredSellerDocumentTypes(
        business.seller.gstStatus,
        business.seller.conditionalIds,
      );
      const latestByType = new Set<string>();
      const documents = business.documents.map((document) => {
        const required = requiredTypes.has(document.type);
        const current = !latestByType.has(document.type);
        latestByType.add(document.type);
        return {
          id: document.id,
          name: document.name,
          type: document.type,
          status: document.status.toLowerCase(),
          version: document.version,
          reason: document.reason,
          reviewerName: document.reviewerName,
          reviewedAt: document.reviewedAt?.toISOString() ?? null,
          submittedAt: document.submittedAt?.toISOString() ?? null,
          required,
          current,
        };
      });

      return {
        id: business.id,
        sellerId: business.seller.user.id,
        name: business.name,
        description: business.description,
        businessType: business.businessType,
        ownerName: business.ownerName,
        subcategory: business.subcategory,
        yearEstablished: business.yearEstablished,
        addressLine: business.addressLine,
        area: business.area,
        district: business.district,
        city: business.city,
        state: business.state,
        postalCode: business.postalCode,
        pickupAddress: business.pickupAddress,
        landmark: business.landmark,
        ownerPhone: business.ownerPhone,
        businessPhone: business.businessPhone,
        email: business.businessEmail,
        whatsapp: business.whatsapp,
        openingHours: business.openingHours,
        status: business.status.toLowerCase(),
        activationStatus: business.activationStatus.toLowerCase(),
        activationRequestedAt:
          business.activationRequestedAt?.toISOString() ?? null,
        activationReviewReason: business.activationReviewReason,
        activationReviewedAt:
          business.activationReviewedAt?.toISOString() ?? null,
        activationReviewer: business.activationReviewer?.name ?? null,
        categories: business.categories.map((category) => ({
          id: category.id,
          name: category.name,
          active:
            category.active &&
            (category.parent === null || category.parent.active),
          parentName: category.parent?.name ?? null,
        })),
        documents,
        seller: {
          id: business.seller.user.id,
          name: business.seller.user.name,
          email: business.seller.user.email,
          phone: business.seller.user.phone,
          accountStatus: business.seller.user.status.toLowerCase(),
          verificationStatus:
            business.seller.verificationStatus.toLowerCase(),
        },
      };
    });
  }

  async reviewBusinessActivation(
    businessId: string,
    input: BusinessActivationReviewDto,
    actor: AuthUser,
  ) {
    const reason = input.reason?.trim() ?? '';
    if (input.decision === 'reject' && !reason) {
      throw new BadRequestException(
        'Provide a reason when rejecting business activation.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "Business"
        WHERE "id" = ${businessId}::uuid
        FOR UPDATE
      `;
      const business = await tx.business.findUnique({
        where: { id: businessId },
        select: {
          id: true,
          sellerId: true,
          status: true,
          activationStatus: true,
          seller: {
            select: {
              verificationStatus: true,
              gstStatus: true,
              conditionalIds: true,
              user: { select: { status: true } },
            },
          },
          documents: {
            select: {
              type: true,
              status: true,
              version: true,
              createdAt: true,
            },
            orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
          },
        },
      });
      if (!business) throw new NotFoundException('Business was not found.');
      if (business.activationStatus !== BusinessActivationStatus.PENDING) {
        throw new ConflictException(
          'This business activation request is no longer pending review.',
        );
      }

      if (input.decision === 'approve') {
        if (business.status === BusinessStatus.SUSPENDED) {
          throw new BadRequestException(
            'This business is suspended. Review the suspension before activation.',
          );
        }
        if (business.seller.user.status !== UserStatus.ACTIVE) {
          throw new BadRequestException(
            `Seller account status is ${business.seller.user.status.toLowerCase()}. Restore the account before business activation.`,
          );
        }
        if (
          business.seller.verificationStatus !== VerificationStatus.APPROVED
        ) {
          throw new BadRequestException(
            `Seller verification status is ${business.seller.verificationStatus.toLowerCase()}. Approve seller verification before business activation.`,
          );
        }

        const latestByType = new Map<string, VerificationStatus>();
        for (const document of business.documents) {
          if (!latestByType.has(document.type)) {
            latestByType.set(document.type, document.status);
          }
        }
        const missing = [
          ...requiredSellerDocumentTypes(
            business.seller.gstStatus,
            business.seller.conditionalIds,
          ),
        ].filter(
          (documentType) =>
            latestByType.get(documentType) !== VerificationStatus.APPROVED,
        );
        if (missing.length) {
          throw new BadRequestException(
            `Approve every required seller document before business activation: ${missing.join(', ')}.`,
          );
        }
      }

      const reviewedAt = new Date();
      const approved = input.decision === 'approve';
      const updated = await tx.business.updateMany({
        where: {
          id: business.id,
          status: business.status,
          activationStatus: BusinessActivationStatus.PENDING,
        },
        data: {
          ...(approved ? { status: BusinessStatus.ACTIVE } : {}),
          activationStatus: approved
            ? BusinessActivationStatus.APPROVED
            : BusinessActivationStatus.REJECTED,
          activationReviewReason: approved ? null : reason,
          activationReviewedAt: reviewedAt,
          activationReviewedBy: actor.id,
        },
      });
      if (updated.count !== 1) {
        throw new ConflictException(
          'Business activation request changed during review. Refresh and try again.',
        );
      }

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: approved
            ? 'Business activation approved'
            : 'Business activation rejected',
          record: business.id,
          details: JSON.stringify({
            sellerId: business.sellerId,
            reason: approved ? '' : reason,
          }),
        },
      });
    });

    return {
      businessId,
      decision: input.decision,
      reason: input.decision === 'reject' ? reason : null,
    };
  }

  async listProducts() {
    const products = await this.prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        business: {
          select: {
            name: true,
            status: true,
            seller: {
              select: {
                userId: true,
                verificationStatus: true,
                user: { select: { status: true } },
              },
            },
          },
        },
        category: {
          select: {
            name: true,
            active: true,
            parent: { select: { name: true, active: true } },
          },
        },
      },
    });
    return products.map((product) => {
      const publicationBlockers: string[] = [];
      if (product.status !== ProductStatus.APPROVED) {
        publicationBlockers.push(`Product status is ${product.status}.`);
      }
      if (product.business.status !== BusinessStatus.ACTIVE) {
        publicationBlockers.push(
          `Business status is ${product.business.status}.`,
        );
      }
      if (
        product.business.seller.verificationStatus !==
        VerificationStatus.APPROVED
      ) {
        publicationBlockers.push(
          `Seller verification is ${product.business.seller.verificationStatus}.`,
        );
      }
      if (product.business.seller.user.status !== UserStatus.ACTIVE) {
        publicationBlockers.push(
          `Seller account is ${product.business.seller.user.status}.`,
        );
      }
      if (
        !product.category.active ||
        (product.category.parent && !product.category.parent.active)
      ) {
        publicationBlockers.push(
          product.category.parent && !product.category.parent.active
            ? `Parent category ${product.category.parent.name} is inactive.`
            : `Product category ${product.category.name} is inactive.`,
        );
      }

      return {
        id: product.id,
        name: product.name,
        updatedAt: product.updatedAt.toISOString(),
        brand:
          product.sellerMetadata &&
          typeof product.sellerMetadata === 'object' &&
          !Array.isArray(product.sellerMetadata) &&
          typeof product.sellerMetadata.brand === 'string'
            ? product.sellerMetadata.brand
            : '',
        collectionTier:
          product.sellerMetadata &&
          typeof product.sellerMetadata === 'object' &&
          !Array.isArray(product.sellerMetadata) &&
          (product.sellerMetadata.collectionTier === 'PREMIUM' ||
            product.sellerMetadata.collectionTier === 'LUXURY')
            ? product.sellerMetadata.collectionTier
            : 'STANDARD',
        seller: product.business.name,
        sellerId: product.business.seller.userId,
        category: product.category.name,
        categoryStatus:
          product.category.active &&
          (!product.category.parent || product.category.parent.active)
            ? 'active'
            : 'inactive',
        parentCategory: product.category.parent?.name ?? null,
        parentCategoryStatus: product.category.parent
          ? product.category.parent.active
            ? 'active'
            : 'inactive'
          : null,
        price: Number(product.price),
        status: product.status.toLowerCase(),
        businessStatus: product.business.status.toLowerCase(),
        sellerVerificationStatus:
          product.business.seller.verificationStatus.toLowerCase(),
        sellerAccountStatus: product.business.seller.user.status.toLowerCase(),
        catalogueEligible: publicationBlockers.length === 0,
        publicationBlockers,
      };
    });
  }

  async updateProductStatus(
    productId: string,
    status: 'approved' | 'rejected' | 'inactive',
    actor: AuthUser,
    reason: string | undefined,
    expectedUpdatedAt: string,
  ) {
    const normalizedReason = reason?.trim();
    if (status === 'rejected' && !normalizedReason) {
      throw new BadRequestException(
        'Provide a reason when rejecting a product.',
      );
    }
    if (normalizedReason && normalizedReason.length > 1000) {
      throw new BadRequestException(
        'Product review reasons must be 1000 characters or fewer.',
      );
    }
    const expectedDate = new Date(expectedUpdatedAt);
    if (Number.isNaN(expectedDate.getTime())) {
      throw new BadRequestException('A valid product version is required.');
    }

    const nextStatus =
      status === 'approved'
        ? ProductStatus.APPROVED
        : status === 'rejected'
          ? ProductStatus.REJECTED
          : ProductStatus.INACTIVE;

    await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: {
          id: true,
          status: true,
          updatedAt: true,
          sellerMetadata: true,
        },
      });
      if (!product) throw new NotFoundException('Product not found.');
      if (product.updatedAt.getTime() !== expectedDate.getTime()) {
        throw new ConflictException(
          'This product changed after you opened it. Refresh the review queue.',
        );
      }

      const expectedStatus =
        status === 'inactive' ? ProductStatus.APPROVED : ProductStatus.PENDING;
      if (product.status !== expectedStatus) {
        throw new ConflictException(
          status === 'inactive'
            ? 'Only approved products can be deactivated.'
            : 'Only products pending review can be approved or rejected.',
        );
      }

      const metadata =
        product.sellerMetadata &&
        typeof product.sellerMetadata === 'object' &&
        !Array.isArray(product.sellerMetadata)
          ? { ...product.sellerMetadata }
          : {};
      if (status === 'rejected') {
        metadata.adminReviewReason = normalizedReason!;
      } else if (status === 'approved') {
        delete metadata.adminReviewReason;
      }

      const updated = await tx.product.updateMany({
        where: {
          id: product.id,
          status: expectedStatus,
          updatedAt: product.updatedAt,
        },
        data: {
          status: nextStatus,
          ...(status !== 'inactive' ? { sellerMetadata: metadata } : {}),
        },
      });
      if (updated.count !== 1) {
        throw new ConflictException(
          'This product changed while the review was in progress. Refresh the review queue.',
        );
      }

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: `Product ${status}`,
          record: product.id,
          details: JSON.stringify({
            status,
            ...(status === 'rejected' ? { reason: normalizedReason } : {}),
          }),
        },
      });
    });
    return { productId, status };
  }

  async updateProductCollectionTier(
    productId: string,
    collectionTier: 'STANDARD' | 'PREMIUM' | 'LUXURY',
    actor: AuthUser,
    expectedUpdatedAt: string,
  ) {
    const expectedDate = new Date(expectedUpdatedAt);
    if (Number.isNaN(expectedDate.getTime())) {
      throw new BadRequestException('A valid product version is required.');
    }

    await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: { id: true, updatedAt: true, sellerMetadata: true },
      });
      if (!product) throw new NotFoundException('Product not found.');
      if (product.updatedAt.getTime() !== expectedDate.getTime()) {
        throw new ConflictException(
          'This product changed after you opened it. Refresh the review queue.',
        );
      }

      const metadata =
        product.sellerMetadata &&
        typeof product.sellerMetadata === 'object' &&
        !Array.isArray(product.sellerMetadata)
          ? { ...product.sellerMetadata }
          : {};
      if (collectionTier === 'STANDARD') delete metadata.collectionTier;
      else metadata.collectionTier = collectionTier;

      const updated = await tx.product.updateMany({
        where: { id: product.id, updatedAt: product.updatedAt },
        data: { sellerMetadata: metadata },
      });
      if (updated.count !== 1) {
        throw new ConflictException(
          'This product changed while the collection tier was being updated. Refresh the review queue.',
        );
      }

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'Product collection tier updated',
          record: product.id,
          details: JSON.stringify({ collectionTier }),
        },
      });
    });

    return { productId, collectionTier };
  }

  async listOrders() {
    const orders = await this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { user: { select: { name: true } } } },
        sellerOrders: {
          select: {
            seller: { select: { user: { select: { name: true } } } },
          },
        },
      },
    });
    return orders.map((order) => ({
      id: order.orderNumber,
      customer: order.customer.user.name,
      seller: order.sellerOrders.map((item) => item.seller.user.name).join(', '),
      status: order.status.toLowerCase(),
      paymentStatus: order.paymentStatus.toLowerCase(),
      date: order.createdAt.toISOString(),
      total: Number(order.total),
    }));
  }

  async getReports() {
    const [topProducts, categories, orderStatuses] = await Promise.all([
      this.prisma.product.findMany({
        take: 10,
        orderBy: { price: 'desc' },
        include: {
          business: { select: { name: true } },
          category: { select: { name: true } },
        },
      }),
      this.prisma.category.findMany({
        include: { _count: { select: { products: true } } },
        orderBy: { name: 'asc' },
      }),
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);
    return {
      topProducts: topProducts.map((product) => ({
        id: product.id,
        name: product.name,
        seller: product.business.name,
        category: product.category.name,
        price: Number(product.price),
      })),
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        products: category._count.products,
        status: category.active ? 'active' : 'inactive',
      })),
      orderStatuses: orderStatuses.map((item) => ({
        status: item.status.toLowerCase(),
        count: item._count._all,
      })),
    };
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
