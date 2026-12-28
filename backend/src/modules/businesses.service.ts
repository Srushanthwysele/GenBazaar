import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BusinessStatus, Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { BusinessProfileDto } from './dto/business-profile.dto';

const BUSINESS_PROFILE_INCLUDE = {
  seller: {
    select: {
      sellerType: true,
      gstStatus: true,
      gstNumber: true,
      verificationStatus: true,
      user: { select: { name: true, email: true, phone: true, status: true } },
    },
  },
  activationReviewer: { select: { name: true } },
  categories: {
    select: {
      id: true,
      name: true,
      slug: true,
      parentId: true,
      active: true,
      displayOrder: true,
      parent: { select: { name: true, active: true } },
    },
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
  },
} satisfies Prisma.BusinessInclude;

type BusinessWithProfile = Prisma.BusinessGetPayload<{
  include: typeof BUSINESS_PROFILE_INCLUDE;
}>;

const PROFILE_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const PROFILE_PHOTOS = {
  logo: 'logoUrl',
  cover: 'coverUrl',
  exterior: 'exteriorUrl',
  interior: 'interiorUrl',
} as const;

function nullableText(value: string | null | undefined) {
  if (value === undefined) return undefined;
  return value?.trim() || null;
}

function slugBase(name: string) {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 160);
  return slug || 'business';
}

function profileSlug(name: string) {
  return `${slugBase(name)}-${randomUUID().slice(0, 8)}`;
}

function validPhone(value: string | null | undefined) {
  return Boolean(
    value && /^(?=(?:.*\d){8})[+0-9() -]{8,18}$/.test(value.trim()),
  );
}

function validEmail(value: string | null | undefined) {
  return Boolean(value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()));
}

function validateHours(value: Record<string, unknown>) {
  const dayKeys = new Set(PROFILE_DAYS);
  if (Object.keys(value).some((day) => !dayKeys.has(day))) {
    throw new BadRequestException('Opening hours contain an invalid day.');
  }
  for (const [day, rawHours] of Object.entries(value)) {
    if (!rawHours || typeof rawHours !== 'object' || Array.isArray(rawHours)) {
      throw new BadRequestException(`Opening hours for ${day} are invalid.`);
    }
    const hours = rawHours as Record<string, unknown>;
    const validKeys = ['closed', 'open', 'close'];
    if (
      Object.keys(hours).some((key) => !validKeys.includes(key)) ||
      typeof hours.closed !== 'boolean' ||
      (hours.open !== '' &&
        (typeof hours.open !== 'string' ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(hours.open))) ||
      (hours.close !== '' &&
        (typeof hours.close !== 'string' ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(hours.close)))
    ) {
      throw new BadRequestException(`Opening hours for ${day} are invalid.`);
    }
    if (!hours.closed && Boolean(hours.open) !== Boolean(hours.close)) {
      throw new BadRequestException(
        `Add both opening and closing times for ${day}.`,
      );
    }
  }
}

function validateMediaUrl(value: string | null | undefined, userId: string) {
  if (!value?.trim()) return null;
  const prefix = `/media/products/${userId}/`;
  const fileName = value.trim().startsWith(prefix)
    ? value.trim().slice(prefix.length)
    : '';
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(
      fileName,
    )
  ) {
    throw new BadRequestException(
      'Business photos must use an image uploaded by this seller.',
    );
  }
  return value.trim();
}

function jsonObject(value: Prisma.JsonValue | null) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : null;
}

@Injectable()
export class BusinessesService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const business = await this.prisma.business.findFirst({
      where: { seller: { userId } },
      orderBy: { createdAt: 'asc' },
      include: BUSINESS_PROFILE_INCLUDE,
    });
    return business ? this.toResponse(business) : null;
  }

  async createProfile(userId: string, input: BusinessProfileDto) {
    const name = input.shopName?.trim();
    if (!name || name.length < 2) {
      throw new BadRequestException(
        'Business name must contain at least 2 characters.',
      );
    }

    try {
      const business = await this.prisma.$transaction(async (tx) => {
        const seller = await tx.sellerProfile.findUnique({
          where: { userId },
          select: { id: true },
        });
        if (!seller) {
          throw new NotFoundException('Seller profile was not found.');
        }

        // Serialize first-profile creation without changing the seller's existing business rows.
        await tx.$queryRaw`
          SELECT "id" FROM "SellerProfile"
          WHERE "id" = ${seller.id}::uuid
          FOR UPDATE
        `;
        const existing = await tx.business.findFirst({
          where: { sellerId: seller.id },
          select: { id: true },
        });
        if (existing) {
          throw new ConflictException(
            'A business profile already exists. Refresh and edit it instead.',
          );
        }

        await this.validateCategoryIds(tx, input.categoryIds);
        const data = this.createData(userId, seller.id, name, input);
        return tx.business.create({
          data,
          include: BUSINESS_PROFILE_INCLUDE,
        });
      });
      return this.toResponse(business);
    } catch (error) {
      this.throwForUniqueConstraint(error);
    }
  }

  async updateProfile(userId: string, input: BusinessProfileDto) {
    try {
      const business = await this.prisma.$transaction(async (tx) => {
        const found = await tx.business.findFirst({
          where: { seller: { userId } },
          orderBy: { createdAt: 'asc' },
          select: { id: true },
        });
        if (!found) {
          throw new NotFoundException('Business profile was not found.');
        }

        await tx.$queryRaw`
          SELECT "id" FROM "Business"
          WHERE "id" = ${found.id}::uuid
          FOR UPDATE
        `;
        const current = await tx.business.findUniqueOrThrow({
          where: { id: found.id },
          include: BUSINESS_PROFILE_INCLUDE,
        });
        if (current.activationStatus === 'PENDING') {
          throw new ConflictException(
            'Business profile changes are locked while activation is pending. Wait for the Admin decision.',
          );
        }
        const data = this.updateData(userId, current, input);
        if (input.categoryIds !== undefined) {
          await this.validateCategoryIds(tx, input.categoryIds);
          data.categories = {
            set: input.categoryIds.map((id) => ({ id })),
          };
        }
        return tx.business.update({
          where: { id: current.id },
          data,
          include: BUSINESS_PROFILE_INCLUDE,
        });
      });
      return this.toResponse(business);
    } catch (error) {
      this.throwForUniqueConstraint(error);
    }
  }

  async requestActivation(userId: string) {
    const businessId = await this.prisma.$transaction(async (tx) => {
      const business = await tx.business.findFirst({
        where: { seller: { userId } },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      if (!business) {
        throw new NotFoundException('Business profile was not found.');
      }

      await tx.$queryRaw`
        SELECT "id" FROM "Business"
        WHERE "id" = ${business.id}::uuid
        FOR UPDATE
      `;
      const current = await tx.business.findUniqueOrThrow({
        where: { id: business.id },
        include: BUSINESS_PROFILE_INCLUDE,
      });
      if (current.status === BusinessStatus.ACTIVE) {
        throw new ConflictException('This business is already active.');
      }
      if (current.status === BusinessStatus.SUSPENDED) {
        throw new ConflictException(
          'This business is suspended. Contact an authorized Admin before requesting activation.',
        );
      }
      if (current.activationStatus === 'PENDING') {
        throw new ConflictException(
          'Business activation is already pending Admin review.',
        );
      }
      if (current.seller.verificationStatus !== 'APPROVED') {
        throw new BadRequestException(
          `Seller verification status is ${current.seller.verificationStatus.toLowerCase()}. Complete Seller Verification and wait for Admin approval before requesting business activation.`,
        );
      }

      const profile = this.toResponse(current);
      if (!profile.completion.isComplete) {
        throw new BadRequestException(
          `Complete the business profile before requesting activation: ${profile.completion.missingRequiredFields.join(', ')}.`,
        );
      }

      const updated = await tx.business.updateMany({
        where: {
          id: current.id,
          status: { not: BusinessStatus.ACTIVE },
          activationStatus: { not: 'PENDING' },
        },
        data: {
          activationStatus: 'PENDING',
          activationRequestedAt: new Date(),
          activationReviewedAt: null,
          activationReviewedBy: null,
          activationReviewReason: null,
        },
      });
      if (updated.count !== 1) {
        throw new ConflictException(
          'Business activation status changed. Refresh and try again.',
        );
      }
      return current.id;
    });

    return this.getProfile(userId).then((profile) => {
      if (!profile || profile.id !== businessId) {
        throw new ConflictException(
          'Business activation was submitted, but the profile could not be refreshed.',
        );
      }
      return profile;
    });
  }

  private createData(
    userId: string,
    sellerId: string,
    name: string,
    input: BusinessProfileDto,
  ): Prisma.BusinessCreateInput {
    const data: Prisma.BusinessCreateInput = {
      name,
      slug: profileSlug(name),
      status: BusinessStatus.DRAFT,
      seller: { connect: { id: sellerId } },
      ...(input.categoryIds !== undefined
        ? { categories: { connect: input.categoryIds.map((id) => ({ id })) } }
        : {}),
    };
    this.applyProfileFields(data, input, userId);
    return data;
  }

  private updateData(
    userId: string,
    current: BusinessWithProfile,
    input: BusinessProfileDto,
  ): Prisma.BusinessUpdateInput {
    const data: Prisma.BusinessUpdateInput = {};
    if (input.shopName !== undefined) {
      const name = input.shopName.trim();
      if (name.length < 2) {
        throw new BadRequestException(
          'Business name must contain at least 2 characters.',
        );
      }
      data.name = name;
    }
    this.applyProfileFields(data, input, userId);
    return data;
  }

  private applyProfileFields(
    data: Prisma.BusinessCreateInput | Prisma.BusinessUpdateInput,
    input: BusinessProfileDto,
    userId: string,
  ) {
    if (input.shopName !== undefined) data.name = input.shopName.trim();
    if (input.ownerName !== undefined)
      data.ownerName = nullableText(input.ownerName);
    if (input.businessType !== undefined)
      data.businessType = nullableText(input.businessType);
    if (input.subcategory !== undefined)
      data.subcategory = nullableText(input.subcategory);
    if (input.yearEstablished !== undefined)
      data.yearEstablished = input.yearEstablished;
    if (input.description !== undefined)
      data.description = nullableText(input.description);
    if (input.addressLine !== undefined)
      data.addressLine = nullableText(input.addressLine);
    if (input.area !== undefined) data.area = nullableText(input.area);
    if (input.landmark !== undefined)
      data.landmark = nullableText(input.landmark);
    if (input.city !== undefined) data.city = nullableText(input.city);
    if (input.district !== undefined)
      data.district = nullableText(input.district);
    if (input.state !== undefined) data.state = nullableText(input.state);
    if (input.postalCode !== undefined)
      data.postalCode = nullableText(input.postalCode);
    if (input.pickupAddress !== undefined)
      data.pickupAddress = nullableText(input.pickupAddress);
    if (input.ownerPhone !== undefined)
      data.ownerPhone = nullableText(input.ownerPhone);
    if (input.businessPhone !== undefined)
      data.businessPhone = nullableText(input.businessPhone);
    if (input.email !== undefined)
      data.businessEmail = nullableText(input.email);
    if (input.whatsapp !== undefined)
      data.whatsapp = nullableText(input.whatsapp);
    if (input.openingHours !== undefined) {
      if (input.openingHours === null) {
        data.openingHours = Prisma.DbNull;
      } else {
        validateHours(input.openingHours);
        data.openingHours = input.openingHours as Prisma.InputJsonObject;
      }
    }
    if (input.photos) {
      for (const [key, column] of Object.entries(PROFILE_PHOTOS)) {
        const value = input.photos[key as keyof typeof PROFILE_PHOTOS];
        if (value !== undefined) {
          data[column] = validateMediaUrl(value, userId);
        }
      }
    }
  }

  private async validateCategoryIds(
    tx: Prisma.TransactionClient,
    categoryIds: string[] | undefined,
  ) {
    if (categoryIds === undefined || categoryIds.length === 0) return;
    const categories = await tx.category.findMany({
      where: { id: { in: categoryIds } },
      select: {
        id: true,
        active: true,
        parentId: true,
        parent: { select: { name: true, active: true } },
      },
    });
    if (
      categories.length !== categoryIds.length ||
      categories.some(
        (category) =>
          !category.active ||
          (category.parentId !== null && !category.parent?.active),
      )
    ) {
      throw new BadRequestException('Choose only active business categories.');
    }
  }

  private toResponse(business: BusinessWithProfile) {
    const { seller } = business;
    const effectiveBusinessType =
      business.businessType || seller.sellerType || '';
    const email = business.businessEmail || seller.user.email || '';
    const phone =
      business.ownerPhone || business.businessPhone || seller.user.phone || '';
    const activeCategories = business.categories.filter(
      (category) =>
        category.active &&
        (category.parentId === null || category.parent?.active),
    );
    const checks: Array<[boolean, string]> = [
      [business.name.trim().length >= 2, 'Business name'],
      [Boolean(effectiveBusinessType), 'Business type'],
      [activeCategories.length > 0, 'Business categories'],
      [Boolean(business.description?.trim()), 'Business description'],
      [
        Boolean(
          business.addressLine?.trim() &&
          business.city?.trim() &&
          business.state?.trim() &&
          business.postalCode?.trim(),
        ),
        'Complete business address',
      ],
      [validEmail(email), 'Business email'],
      [validPhone(phone), 'Business phone'],
    ];
    if (seller.gstStatus === 'gst_registered') {
      checks.push([
        Boolean(
          seller.gstNumber && /^\d{2}[A-Z0-9]{13}$/.test(seller.gstNumber),
        ),
        'GST registration',
      ]);
    }
    const completed = checks.filter(([complete]) => complete).length;
    const missingRequiredFields = checks
      .filter(([complete]) => !complete)
      .map(([, label]) => label);

    return {
      id: business.id,
      businessStatus: business.status.toLowerCase(),
      sellerAccountStatus: seller.user.status.toLowerCase(),
      activationStatus:
        business.status === BusinessStatus.ACTIVE
          ? 'active'
          : business.activationStatus.toLowerCase(),
      activationReviewReason: business.activationReviewReason,
      activationRequestedAt:
        business.activationRequestedAt?.toISOString() ?? null,
      activationReviewedAt:
        business.activationReviewedAt?.toISOString() ?? null,
      activationReviewer: business.activationReviewer?.name ?? null,
      verificationStatus: seller.verificationStatus.toLowerCase(),
      shopName: business.name,
      ownerName: business.ownerName || seller.user.name || '',
      businessType: effectiveBusinessType,
      subcategory: business.subcategory || '',
      yearEstablished: business.yearEstablished,
      description: business.description || '',
      categoryIds: business.categories.map(({ id }) => id),
      categories: business.categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        parentId: category.parentId,
        parentName: category.parent?.name ?? null,
        active:
          category.active &&
          (category.parentId === null || Boolean(category.parent?.active)),
        displayOrder: category.displayOrder,
      })),
      addressLine: business.addressLine || '',
      area: business.area || '',
      district: business.district || '',
      city: business.city || '',
      state: business.state || '',
      postalCode: business.postalCode || '',
      pickupAddress: business.pickupAddress || '',
      landmark: business.landmark || '',
      ownerPhone: business.ownerPhone || seller.user.phone || '',
      businessPhone: business.businessPhone || '',
      email,
      whatsapp: business.whatsapp || '',
      openingHours: jsonObject(business.openingHours),
      photos: {
        logo: business.logoUrl,
        cover: business.coverUrl,
        exterior: business.exteriorUrl,
        interior: business.interiorUrl,
      },
      completion: {
        percent: Math.round((completed / checks.length) * 100),
        completed,
        total: checks.length,
        isComplete: completed === checks.length,
        missingRequiredFields,
      },
    };
  }

  private throwForUniqueConstraint(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'A business with these details already exists.',
      );
    }
    throw error;
  }
}
