import { Injectable, NotFoundException } from '@nestjs/common';
import {
  BusinessStatus,
  ProductStatus,
  ReviewStatus,
  UserStatus,
  VerificationStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

const PRODUCT_INCLUDE = {
  category: { include: { parent: true } },
  business: { include: { seller: true } },
  images: { orderBy: { sortOrder: 'asc' } },
  inventory: true,
  reviews: {
    where: { status: ReviewStatus.VISIBLE },
    select: { rating: true },
  },
} satisfies Prisma.ProductInclude;

type ProductWithDetails = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_INCLUDE;
}>;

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
  category: { is: { active: true } },
  inventory: { is: { quantity: { gt: 0 } } },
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
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price,
    originalPrice: price,
    seller: product.business.name,
    sellerSlug: product.business.slug,
    category: product.category.name,
    categoryId: product.category.slug,
    subcategory: product.category.parent?.name ?? product.category.name,
    image: product.images[0]?.url ?? null,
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
