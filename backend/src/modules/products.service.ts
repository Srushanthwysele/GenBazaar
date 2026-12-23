import { Injectable, NotFoundException } from '@nestjs/common';
import {
  BusinessStatus,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  ReviewStatus,
  UserStatus,
  VerificationStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { ProductQueryDto } from './dto/product-query.dto';

const PRODUCT_INCLUDE = {
  category: { include: { parent: true } },
  business: { include: { seller: true } },
  images: { orderBy: { sortOrder: 'asc' } },
  inventory: true,
  variants: {
    include: {
      inventory: true,
    },
  },
  reviews: {
    where: {
      status: ReviewStatus.VISIBLE,
      orderItem: {
        is: {
          order: {
            is: {
              status: OrderStatus.DELIVERED,
              paymentStatus: PaymentStatus.PAID,
            },
          },
        },
      },
    },
    select: { rating: true },
  },
} satisfies Prisma.ProductInclude;

type ProductWithDetails = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_INCLUDE;
}>;

type PublicSellerMetadata = {
  brand?: string | null;
  mrp?: number | null;
  productAttributes?: string | null;
  fashionAttributes?: Record<string, string> | null;
};

const PUBLISHED_PRODUCT_FILTER = {
  status: ProductStatus.APPROVED,
  business: {
    is: {
      status: BusinessStatus.ACTIVE,
      seller: {
        is: {
          verificationStatus: VerificationStatus.APPROVED,
          user: { is: { status: UserStatus.ACTIVE } },
        },
      },
    },
  },
  category: {
    is: {
      active: true,
      OR: [{ parentId: null }, { parent: { is: { active: true } } }],
    },
  },
} satisfies Prisma.ProductWhereInput;

function availableQuantity(product: ProductWithDetails) {
  return Math.max(
    0,
    (product.inventory?.quantity ?? 0) - (product.inventory?.reserved ?? 0),
  );
}

function averageRating(product: ProductWithDetails) {
  if (!product.reviews.length) return 0;
  return (
    product.reviews.reduce((sum, review) => sum + review.rating, 0) /
    product.reviews.length
  );
}

function toPublicProduct(product: ProductWithDetails) {
  const price = Number(product.price);
  const metadata =
    product.sellerMetadata &&
    typeof product.sellerMetadata === 'object' &&
    !Array.isArray(product.sellerMetadata)
      ? (product.sellerMetadata as PublicSellerMetadata)
      : {};
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price,
    originalPrice: metadata.mrp ?? price,
    brand: metadata.brand ?? '',
    productAttributes: metadata.productAttributes ?? '',
    fashionAttributes: metadata.fashionAttributes ?? {},
    seller: product.business.name,
    sellerSlug: product.business.slug,
    sellerVerified: true,
    category: product.category.parent?.name ?? product.category.name,
    categoryId: product.category.parent?.slug ?? product.category.slug,
    subcategory: product.category.parent ? product.category.name : null,
    leafCategory: product.category.name,
    leafCategoryId: product.category.slug,
    parentCategory: product.category.parent?.name ?? null,
    parentCategoryId: product.category.parent?.slug ?? null,
    image: product.images[0]?.url ?? null,
    images: product.images.map((image) => ({
      id: image.id,
      url: image.url,
      altText: image.altText,
      sortOrder: image.sortOrder,
    })),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      sku: variant.sku,
      price: variant.price === null ? null : Number(variant.price),
      stock: Math.max(
        0,
        (variant.inventory?.quantity ?? 0) -
          (variant.inventory?.reserved ?? 0),
      ),
    })),
    stock: availableQuantity(product),
    inStock: availableQuantity(product) > 0,
    availability: availableQuantity(product) > 0 ? 'in_stock' : 'out_of_stock',
    rating: averageRating(product),
    ratingCount: product.reviews.length,
    status: 'APPROVED',
  };
}

function normalized(value: string | null | undefined) {
  return (value ?? '').toLocaleLowerCase().trim();
}

function words(product: ProductWithDetails) {
  return new Set(
    `${product.name} ${product.description ?? ''}`
      .toLocaleLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 2),
  );
}

function recommendationScore(
  product: ProductWithDetails,
  current: ProductWithDetails,
) {
  const sameCategory = product.categoryId === current.categoryId;
  const sameSubcategory =
    product.categoryId === current.category.parentId ||
    product.category.parentId === current.categoryId ||
    product.category.parentId === current.category.parentId;
  const currentWords = words(current);
  const sharedWords = [...words(product)].filter((word) =>
    currentWords.has(word),
  ).length;
  const currentPrice = Number(current.price);
  const productPrice = Number(product.price);
  const priceSimilarity =
    currentPrice > 0 && productPrice > 0
      ? Math.max(0, 1 - Math.abs(productPrice - currentPrice) / currentPrice)
      : 0;

  return (
    (sameCategory ? 1000 : 0) +
    (sameSubcategory ? 300 : 0) +
    sharedWords * 20 +
    priceSimilarity * 20 +
    averageRating(product) * Math.log1p(product.reviews.length)
  );
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ProductQueryDto) {
    const where: Prisma.ProductWhereInput = {
      ...PUBLISHED_PRODUCT_FILTER,
      ...(query.category
        ? {
            category: {
              is: {
                active: true,
                OR: [
                  { slug: query.category },
                  { name: { equals: query.category, mode: 'insensitive' } },
                  { parent: { is: { slug: query.category } } },
                  {
                    parent: {
                      is: {
                        name: { equals: query.category, mode: 'insensitive' },
                      },
                    },
                  },
                ],
              },
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              {
                name: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                description: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                business: {
                  is: {
                    name: {
                      contains: query.search,
                      mode: 'insensitive',
                    },
                  },
                },
              },
            ],
          }
        : {}),
      ...(query.minPrice !== undefined || query.maxPrice !== undefined
        ? {
            price: {
              ...(query.minPrice !== undefined
                ? { gte: query.minPrice }
                : {}),
              ...(query.maxPrice !== undefined
                ? { lte: query.maxPrice }
                : {}),
            },
          }
        : {}),
    };

    const products = await this.prisma.product.findMany({
      where,
      include: PRODUCT_INCLUDE,
      orderBy:
        query.sort === 'price-low'
          ? { price: 'asc' }
          : query.sort === 'price-high'
            ? { price: 'desc' }
            : { createdAt: 'desc' },
    });

    const mapped = products
      .map(toPublicProduct)
      .filter(
        (product) =>
          query.availability === 'all' ||
          (query.availability === 'in_stock'
            ? product.inStock
            : !product.inStock),
      );
    const sorted =
      query.sort === 'rating'
        ? mapped.sort((a, b) => b.rating - a.rating)
        : mapped;
    const total = sorted.length;
    const items = sorted.slice(
      (query.page - 1) * query.limit,
      query.page * query.limit,
    );
    return {
      items,
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async getCategories() {
    return this.prisma.category.findMany({
      where: { active: true },
      orderBy: [{ parentId: 'asc' }, { displayOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        parentId: true,
        displayOrder: true,
      },
    });
  }

  async getFeatured() {
    const products = await this.prisma.product.findMany({
      where: PUBLISHED_PRODUCT_FILTER,
      include: PRODUCT_INCLUDE,
      take: 100,
    });
    return products
      .map(toPublicProduct)
      .filter((product) => product.inStock)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 12);
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, ...PUBLISHED_PRODUCT_FILTER },
      include: PRODUCT_INCLUDE,
    });

    if (!product || availableQuantity(product) <= 0) {
      throw new NotFoundException('Product not found.');
    }

    return toPublicProduct(product);
  }

  async getRecommendations(id: string) {
    const current = await this.prisma.product.findFirst({
      where: { id, ...PUBLISHED_PRODUCT_FILTER },
      include: PRODUCT_INCLUDE,
    });

    if (!current || availableQuantity(current) <= 0) {
      throw new NotFoundException('Product not found.');
    }

    const siblingCategoryParentId =
      current.category.parentId ?? current.categoryId;
    const candidates = await this.prisma.product.findMany({
      where: {
        ...PUBLISHED_PRODUCT_FILTER,
        inventory: { is: { quantity: { gt: 0 } } },
        id: { not: current.id },
        images: { some: {} },
        AND: [
          {
            OR: [
              { categoryId: current.categoryId },
              ...(current.category.parentId
                ? [{ categoryId: current.category.parentId }]
                : []),
              { category: { is: { parentId: siblingCategoryParentId } } },
            ],
          },
        ],
      },
      include: PRODUCT_INCLUDE,
      take: 100,
    });

    const uniqueProducts = new Map<string, ProductWithDetails>();
    for (const product of candidates) {
      if (availableQuantity(product) > 0) {
        uniqueProducts.set(product.id, product);
      }
    }

    return [...uniqueProducts.values()]
      .sort(
        (left, right) =>
          recommendationScore(right, current) -
          recommendationScore(left, current),
      )
      .slice(0, 12)
      .map(toPublicProduct);
  }
}
