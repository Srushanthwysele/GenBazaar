import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BusinessStatus,
  Prisma,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { PrismaService } from '../database/prisma.service';
import { setProductQuantity } from './inventory-quantity';
import { SellerProductDto } from './dto/seller-product.dto';

const SELLER_PRODUCT_INCLUDE = {
  category: { include: { parent: true } },
  business: { include: { seller: { select: { userId: true } } } },
  images: { orderBy: { sortOrder: 'asc' } },
  inventory: true,
  variants: { where: { sku: { not: null } }, select: { sku: true } },
} satisfies Prisma.ProductInclude;

type SellerProduct = Prisma.ProductGetPayload<{
  include: typeof SELLER_PRODUCT_INCLUDE;
}>;

type SellerMetadata = {
  brand?: string | null;
  mrp?: number | null;
  lowStockAlert?: number | null;
  productAttributes?: string | null;
  fashionAttributes?: Record<string, string> | null;
  productCode?: string | null;
  adminReviewReason?: string | null;
};

type SelectedProductCategory = {
  id: string;
  active: boolean;
  parentId: string | null;
  parent: { id: string; active: boolean } | null;
};

function assertSelectedCategory(
  category: SelectedProductCategory | null,
  expectedParentCategoryId?: string | null,
): asserts category is SelectedProductCategory {
  if (
    !category ||
    !category.active ||
    (category.parent !== null && !category.parent.active)
  ) {
    throw new BadRequestException('Choose an active product category.');
  }
  if (
    expectedParentCategoryId !== undefined &&
    category.parentId !== expectedParentCategoryId
  ) {
    throw new BadRequestException(
      'Choose a subcategory that belongs to the selected main category.',
    );
  }
}

function metadataOf(value: Prisma.JsonValue | null): SellerMetadata {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : {};
}

function sellerProductResponse(product: SellerProduct) {
  const metadata = metadataOf(product.sellerMetadata);
  const quantity = product.inventory?.quantity ?? 0;
  const reserved = product.inventory?.reserved ?? 0;
  return {
    id: product.id,
    sellerId: product.business.seller.userId,
    name: product.name,
    description: product.description,
    categoryId: product.category.parentId ?? product.categoryId,
    category: product.category.parent?.name ?? product.category.name,
    subcategory: product.category.parent ? product.category.name : null,
    price: Number(product.price),
    status: product.status.toLowerCase(),
    images: product.images.map((image) => ({
      id: image.id,
      url: image.url,
      altText: image.altText,
      sortOrder: image.sortOrder,
    })),
    inventory: {
      quantity,
      reserved,
      availableQuantity: Math.max(0, quantity - reserved),
    },
    productCode:
      metadata.productCode !== undefined
        ? (metadata.productCode ?? '')
        : (product.variants[0]?.sku ?? ''),
    brand: metadata.brand ?? '',
    mrp: metadata.mrp ?? null,
    lowStockAlert: metadata.lowStockAlert ?? null,
    productAttributes: metadata.productAttributes ?? '',
    fashionAttributes: metadata.fashionAttributes ?? {},
    reviewReason: metadata.adminReviewReason ?? null,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

function validateProductText(
  input: SellerProductDto,
  name: string,
  description: string,
  price = input.price,
  mrp = input.mrp,
) {
  if (name.length < 2) {
    throw new BadRequestException(
      'Product name must contain at least 2 characters.',
    );
  }
  if (!description.trim()) {
    throw new BadRequestException('A product description is required.');
  }
  if (mrp !== undefined && mrp !== null && price !== undefined && mrp < price) {
    throw new BadRequestException(
      'MRP cannot be lower than the selling price.',
    );
  }
  if (input.fashionAttributes) {
    const entries = Object.entries(input.fashionAttributes);
    if (
      entries.length > 30 ||
      entries.some(
        ([key, value]) =>
          key.length > 80 || typeof value !== 'string' || value.length > 300,
      )
    ) {
      throw new BadRequestException(
        'Fashion product details contain invalid values.',
      );
    }
  }
}

function validateImageUrls(images: SellerProductDto['images'], userId: string) {
  if (!images) return;
  const seen = new Set<string>();
  for (const image of images) {
    let valid = false;
    const ownUpload = new RegExp(
      `^/media/products/${userId}/[0-9a-f-]{36}\\.(?:jpg|png|webp)$`,
      'i',
    );
    if (ownUpload.test(image.url)) {
      valid = true;
    } else {
      try {
        const url = new URL(image.url);
        const hostname = url.hostname.toLowerCase();
        valid =
          url.protocol === 'https:' &&
          !url.username &&
          !url.password &&
          hostname !== 'localhost' &&
          !hostname.endsWith('.local') &&
          !isIP(hostname.replace(/^\[|\]$/g, ''));
      } catch {
        valid = false;
      }
    }
    if (!valid) {
      throw new BadRequestException(
        'Product images must be secure image URLs or images uploaded by this seller.',
      );
    }
    if (seen.has(image.url)) {
      throw new BadRequestException('Product image URLs must be unique.');
    }
    seen.add(image.url);
  }
}

function metadataWithInput(
  existing: Prisma.JsonValue | null,
  input: SellerProductDto,
): SellerMetadata {
  const metadata = { ...metadataOf(existing) };
  if (input.brand !== undefined) {
    metadata.brand =
      typeof input.brand === 'string' ? input.brand.trim() || null : null;
  }
  if (input.productCode !== undefined) {
    metadata.productCode =
      typeof input.productCode === 'string'
        ? input.productCode.trim() || null
        : null;
  }
  if (input.mrp !== undefined) metadata.mrp = input.mrp;
  if (input.lowStockAlert !== undefined)
    metadata.lowStockAlert = input.lowStockAlert;
  if (input.productAttributes !== undefined) {
    metadata.productAttributes = input.productAttributes;
  }
  if (input.fashionAttributes !== undefined) {
    metadata.fashionAttributes = input.fashionAttributes;
  }
  return metadata;
}

function productSlug(name: string) {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 170);
  return `${slug || 'product'}-${randomUUID().slice(0, 8)}`;
}

@Injectable()
export class SellerProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const products = await this.prisma.product.findMany({
      where: { business: { seller: { userId } } },
      include: SELLER_PRODUCT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return products.map(sellerProductResponse);
  }

  async create(userId: string, input: SellerProductDto) {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const description =
      typeof input.description === 'string' ? input.description.trim() : '';
    const price = input.price;
    if (!input.categoryId || price === undefined) {
      throw new BadRequestException(
        'Product name, description, category and price are required.',
      );
    }
    validateProductText(input, name, description);
    validateImageUrls(input.images, userId);
    if (input.submitForReview && price <= 0) {
      throw new BadRequestException(
        'Selling price must be greater than zero before requesting review.',
      );
    }
    if (input.submitForReview && !input.images?.length) {
      throw new BadRequestException(
        'Add at least one product image before requesting review.',
      );
    }

    try {
      const product = await this.prisma.$transaction(async (tx) => {
        const business = await tx.business.findFirst({
          where: {
            seller: {
              userId,
              user: { status: UserStatus.ACTIVE },
            },
          },
          orderBy: { createdAt: 'asc' },
          select: { id: true },
        });
        if (!business)
          throw new NotFoundException('Seller business profile was not found.');

        const category = await tx.category.findFirst({
          where: { id: input.categoryId, active: true },
          include: { parent: { select: { id: true, active: true } } },
        });
        assertSelectedCategory(category, input.parentCategoryId);

        const metadata = metadataWithInput(null, input);
        const created = await tx.product.create({
          data: {
            businessId: business.id,
            categoryId: category.id,
            name,
            slug: productSlug(name),
            description,
            price,
            sellerMetadata: metadata,
            status: input.submitForReview
              ? ProductStatus.PENDING
              : ProductStatus.DRAFT,
            inventory: { create: { quantity: input.quantity ?? 0 } },
            ...(input.images?.length
              ? {
                  images: {
                    create: input.images.map((image, sortOrder) => ({
                      url: image.url,
                      altText: image.altText?.trim() || name,
                      sortOrder,
                    })),
                  },
                }
              : {}),
          },
          include: SELLER_PRODUCT_INCLUDE,
        });
        const productCode = metadata.productCode?.trim();
        if (productCode) {
          await tx.productVariant.create({
            data: {
              productId: created.id,
              name: 'Seller SKU',
              sku: productCode,
            },
          });
        }
        return tx.product.findUniqueOrThrow({
          where: { id: created.id },
          include: SELLER_PRODUCT_INCLUDE,
        });
      });
      return sellerProductResponse(product);
    } catch (error) {
      this.throwForUniqueConstraint(error);
    }
  }

  async update(userId: string, productId: string, input: SellerProductDto) {
    validateImageUrls(input.images, userId);
    try {
      const product = await this.prisma.$transaction(async (tx) => {
        const current = await tx.product.findFirst({
          where: { id: productId, business: { seller: { userId } } },
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
            variants: { where: { sku: { not: null } } },
          },
        });
        if (!current)
          throw new NotFoundException('Product was not found for this seller.');

        const name =
          input.name === undefined
            ? current.name
            : typeof input.name === 'string'
              ? input.name.trim()
              : '';
        const description =
          input.description === undefined
            ? current.description
            : typeof input.description === 'string'
              ? input.description.trim()
              : '';
        const price = input.price ?? Number(current.price);
        const metadata = metadataWithInput(current.sellerMetadata, input);
        validateProductText(
          input,
          name,
          description ?? '',
          price,
          metadata.mrp,
        );
        const currentMetadata = metadataOf(current.sellerMetadata);
        const categoryId = input.categoryId ?? current.categoryId;
        const category = await tx.category.findFirst({
          where: { id: categoryId, active: true },
          include: { parent: { select: { id: true, active: true } } },
        });
        assertSelectedCategory(category, input.parentCategoryId);

        if (input.submitForReview) {
          if (price <= 0) {
            throw new BadRequestException(
              'Selling price must be greater than zero before requesting review.',
            );
          }
          if (!(input.images ?? current.images).length) {
            throw new BadRequestException(
              'Add at least one product image before requesting review.',
            );
          }
        }

        if (metadata.productCode) {
          const skuOwner = await tx.productVariant.findUnique({
            where: { sku: metadata.productCode },
            select: { id: true, productId: true },
          });
          if (skuOwner && skuOwner.productId !== productId) {
            throw new ConflictException('This product code is already in use.');
          }
        }

        if (input.quantity !== undefined) {
          await setProductQuantity(tx, productId, input.quantity);
        }

        const imagesChanged =
          input.images !== undefined &&
          (input.images.length !== current.images.length ||
            input.images.some(
              (image, index) =>
                image.url !== current.images[index]?.url ||
                (image.altText?.trim() || name) !==
                  (current.images[index]?.altText || current.name),
            ));
        const contentChanged =
          name !== current.name ||
          description !== current.description ||
          price !== Number(current.price) ||
          categoryId !== current.categoryId ||
          imagesChanged ||
          metadata.productCode !==
            (currentMetadata.productCode ?? current.variants[0]?.sku ?? null) ||
          (metadata.brand ?? null) !== (currentMetadata.brand ?? null) ||
          (metadata.mrp ?? null) !== (currentMetadata.mrp ?? null) ||
          (metadata.productAttributes ?? null) !==
            (currentMetadata.productAttributes ?? null) ||
          JSON.stringify(metadata.fashionAttributes ?? {}) !==
            JSON.stringify(currentMetadata.fashionAttributes ?? {});
        const requiresReview = [
          ProductStatus.APPROVED,
          ProductStatus.PAUSED,
          ProductStatus.REJECTED,
        ].some((status) => status === current.status);
        const status =
          input.submitForReview || (contentChanged && requiresReview)
            ? ProductStatus.PENDING
            : current.status;

        const updated = await tx.product.update({
          where: { id: current.id },
          data: {
            name,
            description,
            categoryId,
            price,
            sellerMetadata: metadata,
            status,
            ...(input.images !== undefined
              ? {
                  images: {
                    deleteMany: {},
                    create: input.images.map((image, sortOrder) => ({
                      url: image.url,
                      altText: image.altText?.trim() || name,
                      sortOrder,
                    })),
                  },
                }
              : {}),
          },
          include: SELLER_PRODUCT_INCLUDE,
        });

        if (input.productCode !== undefined) {
          const previousSku = current.variants[0];
          const nextSku = metadata.productCode ?? null;
          if (previousSku && nextSku) {
            await tx.productVariant.updateMany({
              where: { productId, sku: previousSku.sku },
              data: { sku: nextSku },
            });
          } else if (previousSku) {
            await tx.productVariant.updateMany({
              where: { productId, sku: previousSku.sku },
              data: { sku: null },
            });
          } else if (nextSku) {
            await tx.productVariant.create({
              data: { productId, name: 'Seller SKU', sku: nextSku },
            });
          }
        }
        return updated;
      });
      return sellerProductResponse(product);
    } catch (error) {
      this.throwForUniqueConstraint(error);
    }
  }

  async setStatus(
    userId: string,
    productId: string,
    status: 'active' | 'inactive',
  ) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, business: { seller: { userId } } },
      select: {
        id: true,
        status: true,
        business: {
          select: {
            status: true,
            seller: {
              select: {
                verificationStatus: true,
                user: { select: { status: true } },
              },
            },
          },
        },
      },
    });
    if (!product)
      throw new NotFoundException('Product was not found for this seller.');

    if (status === 'active') {
      if (product.status !== ProductStatus.PAUSED) {
        throw new BadRequestException(
          'Only a seller-paused, approved product can be activated.',
        );
      }
      if (
        product.business.seller.user.status !== UserStatus.ACTIVE
      ) {
        throw new ForbiddenException(
          `Seller account status is ${product.business.seller.user.status.toLowerCase()}. Contact an authorized Admin to restore your account before activating products.`,
        );
      }
      if (
        product.business.seller.verificationStatus !==
        VerificationStatus.APPROVED
      ) {
        throw new ForbiddenException(
          `Seller verification status is ${product.business.seller.verificationStatus.toLowerCase()}. Complete Seller Verification and wait for Admin approval before activating products.`,
        );
      }
      if (product.business.status !== BusinessStatus.ACTIVE) {
        throw new ForbiddenException(
          `Business status is ${product.business.status.toLowerCase()}. Complete your business profile and request Admin activation before activating products.`,
        );
      }
      const updated = await this.prisma.product.updateMany({
        where: {
          id: product.id,
          status: ProductStatus.PAUSED,
          business: {
            status: BusinessStatus.ACTIVE,
            seller: {
              userId,
              verificationStatus: VerificationStatus.APPROVED,
              user: { status: UserStatus.ACTIVE },
            },
          },
        },
        data: { status: ProductStatus.APPROVED },
      });
      if (!updated.count)
        throw new ConflictException(
          'Product or seller eligibility changed while activation was being processed. Refresh and try again.',
        );
    } else {
      if (product.status !== ProductStatus.APPROVED) {
        throw new BadRequestException(
          'Only approved products can be deactivated.',
        );
      }
      const updated = await this.prisma.product.updateMany({
        where: {
          id: product.id,
          status: ProductStatus.APPROVED,
          business: { seller: { userId } },
        },
        data: { status: ProductStatus.PAUSED },
      });
      if (!updated.count)
        throw new ConflictException(
          'Product status changed. Refresh and try again.',
        );
    }
    return this.getOwnedProduct(userId, productId);
  }

  async archive(userId: string, productId: string) {
    const updated = await this.prisma.product.updateMany({
      where: {
        id: productId,
        business: { seller: { userId } },
        status: { not: ProductStatus.ARCHIVED },
      },
      data: { status: ProductStatus.ARCHIVED },
    });
    if (!updated.count) {
      const product = await this.prisma.product.findFirst({
        where: { id: productId, business: { seller: { userId } } },
        select: { id: true },
      });
      if (!product)
        throw new NotFoundException('Product was not found for this seller.');
    }
    return this.getOwnedProduct(userId, productId);
  }

  private async getOwnedProduct(userId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, business: { seller: { userId } } },
      include: SELLER_PRODUCT_INCLUDE,
    });
    if (!product)
      throw new NotFoundException('Product was not found for this seller.');
    return sellerProductResponse(product);
  }

  private throwForUniqueConstraint(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('This product code is already in use.');
    }
    throw error;
  }
}
