import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, VerificationStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { InventoryUpdateDto } from './dto/inventory-update.dto';
import { setProductQuantity } from './inventory-quantity';
import {
  VerificationDocumentStorageService,
  type VerificationDocumentUpload,
} from './verification-document-storage.service';

const DOC_TYPES = new Set([
  'pan',
  'photo_id',
  'address_proof',
  'bank_proof',
  'udyam',
  'shop_permission',
  'letter_of_authority',
  'manufacturing_licence',
  'importer_exporter_code',
  'import_compliance',
  'fssai',
  'bis_certificate',
  'brand_authorisation',
  'cosmetics_manufacturing_licence',
  'cosmetics_import_registration',
  'gst_registration',
  'gst_enrolment',
  'retail_drug_licence',
  'registered_pharmacist_certificate',
  'food_manufacturing_licence',
  'food_supplier_invoices',
  'food_premises_permission',
  'electronics_import_compliance',
  'beauty_supplier_evidence',
  'general_supplier_invoices',
  'product_safety_certification',
  'medical_device_sale_registration',
  'health_cosmetics_compliance',
  'health_product_compliance',
]);
const LOW_STOCK_THRESHOLD = 10;
const MAX_INT = 2_147_483_647;

type InventoryProduct = Prisma.ProductGetPayload<{
  include: {
    images: true;
    inventory: true;
    business: true;
  };
}>;

function inventoryItem(product: InventoryProduct) {
  const quantity = product.inventory?.quantity ?? 0;
  const reserved = product.inventory?.reserved ?? 0;
  const availableQuantity = Math.max(0, quantity - reserved);
  const stockStatus =
    availableQuantity === 0
      ? 'out_of_stock'
      : availableQuantity <= LOW_STOCK_THRESHOLD
        ? 'low_stock'
        : 'in_stock';
  return {
    productId: product.id,
    name: product.name,
    description: product.description,
    price: Number(product.price),
    image: product.images[0]?.url ?? null,
    images: product.images,
    seller: product.business.name,
    sellerSlug: product.business.slug,
    quantity,
    reserved,
    availableQuantity,
    lowStock: stockStatus === 'low_stock',
    stockStatus,
    updatedAt: product.updatedAt,
  };
}

@Injectable()
export class SellersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentStorage: VerificationDocumentStorageService,
  ) {}

  async listInventory(userId: string) {
    const products = await this.prisma.product.findMany({
      where: { business: { seller: { userId } } },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        inventory: true,
        business: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return products.map(inventoryItem);
  }

  async getInventory(userId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        business: { seller: { userId } },
      },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        inventory: true,
        business: true,
      },
    });
    if (!product) {
      throw new NotFoundException('Product was not found for this seller.');
    }
    return inventoryItem(product);
  }

  async updateInventory(
    userId: string,
    productId: string,
    input: InventoryUpdateDto,
  ) {
    const operation = input.operation ?? 'set';
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        business: { seller: { userId } },
      },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException('Product was not found for this seller.');
    }

    await this.prisma.$transaction(async (tx) => {
      if (operation === 'set') {
        await setProductQuantity(tx, productId, input.quantity);
        return;
      }

      if (operation === 'increase') {
        const updated = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
          INSERT INTO "Inventory" ("id", "productId", "variantId", "quantity", "reserved")
          VALUES (${randomUUID()}::uuid, ${productId}::uuid, NULL, ${input.quantity}, 0)
          ON CONFLICT ("productId") DO UPDATE
          SET "quantity" = "Inventory"."quantity" + EXCLUDED."quantity"
          WHERE "Inventory"."quantity" <= ${MAX_INT} - EXCLUDED."quantity"
            AND "Inventory"."reserved" - "Inventory"."quantity" <= EXCLUDED."quantity"
          RETURNING "id"
        `);
        if (updated.length !== 1) {
          const inventory = await tx.inventory.findUnique({
            where: { productId },
            select: { quantity: true, reserved: true },
          });
          if (inventory && inventory.quantity > MAX_INT - input.quantity) {
            throw new BadRequestException(
              'The stock quantity exceeds the supported maximum.',
            );
          }
          throw new BadRequestException(
            'The stock increase must leave quantity at or above the reserved amount.',
          );
        }
        return;
      }

      const updated = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        UPDATE "Inventory"
        SET "quantity" = "quantity" - ${input.quantity}
        WHERE "productId" = ${productId}::uuid
          AND "quantity" >= ${input.quantity}
          AND "reserved" <= "quantity" - ${input.quantity}
        RETURNING "id"
      `);
      if (updated.length !== 1) {
        throw new BadRequestException(
          'Stock cannot be decreased below the quantity already reserved or below zero.',
        );
      }
    });

    return this.getInventory(userId, productId);
  }

  async saveVerificationDocument(
    userId: string,
    documentType: string,
    file: VerificationDocumentUpload,
  ) {
    if (!DOC_TYPES.has(documentType)) {
      throw new BadRequestException('Unknown verification document type.');
    }
    const business = await this.prisma.business.findFirst({
      where: { seller: { userId } },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        seller: { select: { id: true, verificationStatus: true } },
      },
    });
    if (!business) {
      throw new NotFoundException('Seller business profile was not found.');
    }
    const openSubmission =
      await this.prisma.sellerVerificationSubmission.findFirst({
        where: {
          sellerId: business.seller.id,
          status: VerificationStatus.PENDING,
        },
        select: { id: true },
      });
    if (openSubmission) {
      throw new ConflictException(
        'Documents cannot be changed while a submission is under review.',
      );
    }
    const latestDocument = await this.prisma.businessDocument.findFirst({
      where: { businessId: business.id, type: documentType },
      orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
      select: { status: true, version: true },
    });
    if (
      business.seller.verificationStatus === VerificationStatus.APPROVED &&
      latestDocument?.status === VerificationStatus.APPROVED
    ) {
      throw new ConflictException(
        'Approved documents can only be replaced after an Admin requests changes.',
      );
    }

    const storedFile = await this.documentStorage.save(file);
    try {
      const document = await this.prisma.businessDocument.create({
        data: {
          businessId: business.id,
          name: storedFile.originalFilename.slice(0, 160),
          type: documentType,
          fileUrl: storedFile.storageKey,
          originalFilename: storedFile.originalFilename,
          mimeType: storedFile.mimeType,
          fileSize: storedFile.fileSize,
          version: (latestDocument?.version ?? 0) + 1,
          status: VerificationStatus.DRAFT,
        },
        select: {
          id: true,
          name: true,
          type: true,
          status: true,
          version: true,
          createdAt: true,
        },
      });
      return {
        ...document,
        status: document.status.toLowerCase(),
        createdAt: document.createdAt.toISOString(),
      };
    } catch (error) {
      try {
        await this.documentStorage.remove(storedFile.storageKey);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'The document record failed and its uploaded file could not be removed.',
        );
      }
      throw error;
    }
  }
}
