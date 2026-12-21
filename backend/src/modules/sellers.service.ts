import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, VerificationStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { PrismaService } from '../database/prisma.service';
import { InventoryUpdateDto } from './dto/inventory-update.dto';

type SellerDocumentUpload = { buffer: Buffer; mimetype: string; originalname: string; size: number };
const DOC_TYPES = new Set(['pan', 'photo_id', 'address_proof', 'bank_proof', 'udyam', 'shop_permission', 'letter_of_authority', 'manufacturing_licence', 'importer_exporter_code', 'import_compliance', 'fssai', 'bis_certificate', 'brand_authorisation', 'cosmetics_manufacturing_licence', 'cosmetics_import_registration', 'gst_registration', 'gst_enrolment', 'retail_drug_licence', 'registered_pharmacist_certificate']);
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
  constructor(private readonly prisma: PrismaService) {}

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
      select: {
        id: true,
        inventory: {
          select: { id: true, quantity: true },
        },
      },
    });
    if (!product) {
      throw new NotFoundException('Product was not found for this seller.');
    }

    await this.prisma.$transaction(async (tx) => {
      if (operation === 'set') {
        await tx.inventory.upsert({
          where: { productId },
          create: { productId, quantity: input.quantity },
          update: { quantity: input.quantity },
        });
        return;
      }

      if (operation === 'increase') {
        if (product.inventory) {
          const updated = await tx.inventory.updateMany({
            where: {
              id: product.inventory.id,
              productId,
              quantity: { lte: MAX_INT - input.quantity },
            },
            data: { quantity: { increment: input.quantity } },
          });
          if (updated.count !== 1) {
            throw new BadRequestException(
              'The stock quantity exceeds the supported maximum.',
            );
          }
          return;
        }
        await tx.inventory.upsert({
          where: { productId },
          create: { productId, quantity: input.quantity },
          update: { quantity: { increment: input.quantity } },
        });
        return;
      }

      if (!product.inventory) {
        throw new BadRequestException(
          'Inventory has not been initialized for this product.',
        );
      }
      const updated = await tx.inventory.updateMany({
        where: {
          id: product.inventory.id,
          productId,
          quantity: { gte: input.quantity },
        },
        data: { quantity: { decrement: input.quantity } },
      });
      if (updated.count !== 1) {
        throw new BadRequestException(
          'The requested quantity exceeds available stock.',
        );
      }
    });

    return this.getInventory(userId, productId);
  }

  async saveVerificationDocument(userId: string, documentType: string, file: SellerDocumentUpload) {
    if (!DOC_TYPES.has(documentType)) throw new BadRequestException('Unknown verification document type.');
    if (file.size > 5 * 1024 * 1024) throw new BadRequestException('Files must be 5 MB or smaller.');
    const signatures: Record<string, { mime: string; bytes: number[] }> = {
      'application/pdf': { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },
      'image/jpeg': { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
      'image/png': { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
    };
    const signature = signatures[file.mimetype];
    if (!signature || !signature.bytes.every((byte, index) => file.buffer[index] === byte)) throw new BadRequestException('File content does not match a supported PDF, JPG or PNG format.');

    const business = await this.prisma.business.findFirst({ where: { seller: { userId } }, orderBy: { createdAt: 'asc' } });
    if (!business) throw new NotFoundException('Seller business profile was not found.');
    const privateDirectory = resolve(process.env.SELLER_DOCUMENT_STORAGE_DIR || join(process.cwd(), 'private', 'seller-documents'));
    await mkdir(privateDirectory, { recursive: true, mode: 0o700 });
    const extension = signature.mime === 'application/pdf' ? '.pdf' : signature.mime === 'image/jpeg' ? '.jpg' : '.png';
    const storageName = `${randomUUID()}${extension}`;
    const storagePath = join(privateDirectory, storageName);
    await writeFile(storagePath, file.buffer, { mode: 0o600, flag: 'wx' });
    try {
      const name = file.originalname.slice(0, 160) || `Seller document${extname(file.originalname)}`;
      const prior = await this.prisma.businessDocument.findFirst({ where: { businessId: business.id, type: documentType, name }, select: { id: true, fileUrl: true } });
      const document = prior
        ? await this.prisma.businessDocument.update({ where: { id: prior.id }, data: { fileUrl: storagePath, status: VerificationStatus.PENDING, reason: null }, select: { id: true, name: true, type: true, status: true, createdAt: true } })
        : await this.prisma.businessDocument.create({ data: { businessId: business.id, name, type: documentType, fileUrl: storagePath, status: VerificationStatus.PENDING }, select: { id: true, name: true, type: true, status: true, createdAt: true } });
      if (prior && prior.fileUrl !== storagePath) {
        const { unlink } = await import('node:fs/promises');
        await unlink(prior.fileUrl).catch(() => undefined);
      }
      return { ...document, status: document.status.toLowerCase(), createdAt: document.createdAt.toISOString() };
    } catch (error) {
      const { unlink } = await import('node:fs/promises');
      await unlink(storagePath).catch(() => undefined);
      throw error;
    }
  }
}
