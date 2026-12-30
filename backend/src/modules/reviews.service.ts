import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BusinessStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
  ProductStatus,
  ReviewStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { CreateReviewDto } from './dto/create-review.dto';
import { PrismaService } from '../database/prisma.service';
import { EliteAccessService } from './elite-access.service';

type ReviewPhotoUpload = {
  buffer: Buffer;
  mimetype: string;
  size: number;
};

const PHOTO_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
} as const;

const PUBLIC_PRODUCT_FILTER = {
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
} satisfies Prisma.ProductWhereInput;

function photoDirectory() {
  return resolve(
    process.env.REVIEW_PHOTO_STORAGE_DIR ||
      join(process.cwd(), 'private', 'review-photos'),
  );
}

function hasExpectedImageSignature(file: ReviewPhotoUpload) {
  if (file.mimetype === 'image/jpeg') {
    return file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
  }
  if (file.mimetype === 'image/png') {
    return file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (file.mimetype === 'image/webp') {
    return file.buffer.toString('ascii', 0, 4) === 'RIFF'
      && file.buffer.toString('ascii', 8, 12) === 'WEBP';
  }
  return false;
}

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eliteAccess: EliteAccessService,
  ) {}

  async findByProduct(productId: string, userId?: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, ...PUBLIC_PRODUCT_FILTER },
      select: { id: true, sellerMetadata: true },
    });
    if (!product) throw new NotFoundException('Product not found.');
    await this.eliteAccess.assertPublicProductAccess(
      userId,
      product.sellerMetadata,
    );

    const reviews = await this.prisma.review.findMany({
      where: {
        productId,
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
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        rating: true,
        text: true,
        photoKeys: true,
        createdAt: true,
      },
    });
    const averageRating = reviews.length
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0;
    return {
      averageRating,
      ratingCount: reviews.length,
      items: reviews.map((review) => ({
        ...review,
        verifiedBuyer: true,
        createdAt: review.createdAt.toISOString(),
      })),
    };
  }

  async getEligibleOrderItems(userId: string, productId: string) {
    await this.assertReviewProductAccess(userId, productId);
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!customer) return [];

    return this.prisma.orderItem.findMany({
      where: {
        productId,
        order: {
          customerId: customer.id,
          status: OrderStatus.DELIVERED,
          paymentStatus: PaymentStatus.PAID,
        },
        review: { is: null },
      },
      orderBy: { order: { createdAt: 'desc' } },
      select: { id: true, productName: true, variantName: true },
    });
  }

  async create(
    userId: string,
    productId: string,
    input: CreateReviewDto,
    photos: ReviewPhotoUpload[] = [],
  ) {
    await this.assertReviewProductAccess(userId, productId);
    if (!input.text.trim()) {
      throw new BadRequestException('Write a short review before submitting.');
    }

    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!customer) throw new ForbiddenException('A customer profile is required.');

    const orderItem = await this.prisma.orderItem.findFirst({
      where: {
        id: input.orderItemId,
        productId,
        order: {
          customerId: customer.id,
          status: OrderStatus.DELIVERED,
          paymentStatus: PaymentStatus.PAID,
        },
        review: { is: null },
      },
      select: { id: true },
    });
    if (!orderItem) {
      throw new ForbiddenException(
        'A delivered purchase of this product is required to leave a review.',
      );
    }

    const directory = photoDirectory();
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const photoKeys: string[] = [];
    try {
      for (const photo of photos) {
        const extension = PHOTO_TYPES[photo.mimetype as keyof typeof PHOTO_TYPES];
        if (
          !extension ||
          photo.size > 5 * 1024 * 1024 ||
          !hasExpectedImageSignature(photo)
        ) {
          throw new BadRequestException(
            'Choose valid JPG, PNG or WebP photos under 5 MB.',
          );
        }
        const key = `${randomUUID()}${extension}`;
        await writeFile(join(directory, key), photo.buffer, {
          mode: 0o600,
          flag: 'wx',
        });
        photoKeys.push(key);
      }

      const review = await this.prisma.review.create({
        data: {
          orderItemId: orderItem.id,
          productId,
          customerId: userId,
          rating: input.rating,
          text: input.text.trim(),
          photoKeys,
        },
        select: {
          id: true,
          rating: true,
          text: true,
          photoKeys: true,
          createdAt: true,
        },
      });
      return {
        ...review,
        verifiedBuyer: true,
        createdAt: review.createdAt.toISOString(),
      };
    } catch (error) {
      const cleanupResults = await Promise.allSettled(
        photoKeys.map((key) => unlink(join(directory, key))),
      );
      const cleanupError = cleanupResults.find(
        (result): result is PromiseRejectedResult =>
          result.status === 'rejected',
      );
      if (cleanupError) {
        throw new AggregateError(
          [error, cleanupError.reason],
          'Review submission failed and its uploaded photo could not be cleaned up.',
        );
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('This purchase has already been reviewed.');
      }
      throw error;
    }
  }

  private async assertReviewProductAccess(userId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, ...PUBLIC_PRODUCT_FILTER },
      select: { sellerMetadata: true },
    });
    if (!product) throw new NotFoundException('Product not found.');
    await this.eliteAccess.assertPublicProductAccess(
      userId,
      product.sellerMetadata,
    );
  }

  async getPhoto(key: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(key)) {
      throw new NotFoundException('Review photo not found.');
    }
    const review = await this.prisma.review.findFirst({
      where: { photoKeys: { has: key }, status: ReviewStatus.VISIBLE },
      select: { id: true },
    });
    if (!review) throw new NotFoundException('Review photo not found.');
    const filePath = join(photoDirectory(), key);
    try {
      const buffer = await readFile(filePath);
      const extension = extname(key).toLowerCase();
      const mimeType = extension === '.jpg'
        ? 'image/jpeg'
        : extension === '.png' ? 'image/png' : 'image/webp';
      return { buffer, mimeType };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException('Review photo not found.');
      }
      throw error;
    }
  }
}
