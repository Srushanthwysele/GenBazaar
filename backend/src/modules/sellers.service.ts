import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { VerificationStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { PrismaService } from '../database/prisma.service';

type SellerDocumentUpload = { buffer: Buffer; mimetype: string; originalname: string; size: number };
const DOC_TYPES = new Set(['pan', 'photo_id', 'address_proof', 'bank_proof', 'udyam', 'shop_permission', 'letter_of_authority', 'manufacturing_licence', 'importer_exporter_code', 'import_compliance', 'fssai', 'bis_certificate', 'brand_authorisation', 'cosmetics_manufacturing_licence', 'cosmetics_import_registration', 'gst_registration', 'gst_enrolment', 'retail_drug_licence', 'registered_pharmacist_certificate', 'food_manufacturing_licence', 'food_supplier_invoices', 'food_premises_permission', 'electronics_import_compliance', 'beauty_supplier_evidence', 'general_supplier_invoices', 'product_safety_certification', 'medical_device_sale_registration', 'health_cosmetics_compliance', 'health_product_compliance']);

@Injectable()
export class SellersService {
  constructor(private readonly prisma: PrismaService) {}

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
