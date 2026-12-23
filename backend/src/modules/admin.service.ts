import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BusinessStatus,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import type { AuthUser } from './auth/auth-user.interface';
import { createReadStream } from 'node:fs';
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
        businessAddress: '',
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
          businesses: { select: { id: true, documents: { select: { type: true } } } },
        },
      });
      if (!seller) throw new NotFoundException('Seller account not found.');

      if (input.action === 'approve') {
        if (seller.signatureStatus !== 'VERIFIED') {
          throw new BadRequestException('Seller agreement eSign must be verified by the configured provider before account approval.');
        }
        const requiredTypes = new Set(['pan', 'photo_id', 'address_proof', 'bank_proof']);
        requiredTypes.add(seller.gstStatus === 'gst_registered' ? 'gst_registration' : 'gst_enrolment');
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
        };
        for (const [conditionId, documentType] of Object.entries(conditionalDocumentTypes)) {
          if (seller.conditionalIds.includes(conditionId)) requiredTypes.add(documentType);
        }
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
            parent: { select: { active: true } },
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
        publicationBlockers.push('Product category is inactive.');
      }

      return {
        id: product.id,
        name: product.name,
        seller: product.business.name,
        sellerId: product.business.seller.userId,
        category: product.category.name,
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
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) throw new NotFoundException('Product not found.');
    const nextStatus =
      status === 'approved'
        ? ProductStatus.APPROVED
        : status === 'rejected'
          ? ProductStatus.REJECTED
          : ProductStatus.INACTIVE;
    await this.prisma.$transaction([
      this.prisma.product.update({
        where: { id: product.id },
        data: { status: nextStatus },
      }),
      this.prisma.auditLog.create({
        data: {
          actorId: actor.id,
          action: `Product ${status}`,
          record: product.id,
          details: JSON.stringify({ status }),
        },
      }),
    ]);
    return { productId, status };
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
