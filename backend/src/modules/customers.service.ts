import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  BusinessStatus,
  CustomerShoppingMode,
  EliteMembershipStatus,
  Prisma,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { randomBytes, randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import type { AuthUser, CustomerAddress } from './auth/auth-user.interface';
import { CustomerAddressDto } from './dto/customer-address.dto';
import { DeactivateCustomerAccountDto } from './dto/deactivate-customer-account.dto';
import { DeleteCustomerAccountDto } from './dto/delete-customer-account.dto';
import { UpdateCustomerProfileDto } from './dto/update-customer-profile.dto';
import { ChangeCustomerPasswordDto } from './dto/change-customer-password.dto';
import { PrismaService } from '../database/prisma.service';
import { isStrongPassword } from './password-validation';
import { getEliteAccessMode, EliteAccessService, isLuxuryProductMetadata } from './elite-access.service';

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eliteAccess: EliteAccessService,
  ) {}

  private async getCustomerProfileId(userId: string): Promise<string> {
    const profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new ForbiddenException('A customer account is required.');
    }
    return profile.id;
  }

  private toWishlistItem(entry: {
    id: string;
    createdAt: Date;
    product: {
      id: string;
      name: string;
      description: string | null;
      price: Prisma.Decimal;
      status: ProductStatus;
      images: Array<{ id: string; url: string; altText: string | null }>;
      inventory: { quantity: number; reserved: number } | null;
      business: {
        name: string;
        slug: string;
        status: BusinessStatus;
        seller: {
          verificationStatus: VerificationStatus;
          user: { status: UserStatus };
        };
      };
      category: { name: string; slug: string; active: boolean };
    };
  }) {
    const stock = Math.max(
      0,
      (entry.product.inventory?.quantity ?? 0) -
        (entry.product.inventory?.reserved ?? 0),
    );
    const active =
      entry.product.status === ProductStatus.APPROVED &&
      entry.product.business.status === BusinessStatus.ACTIVE &&
      entry.product.business.seller.verificationStatus ===
        VerificationStatus.APPROVED &&
      entry.product.business.seller.user.status === UserStatus.ACTIVE &&
      entry.product.category.active;
    return {
      id: entry.id,
      productId: entry.product.id,
      name: entry.product.name,
      description: entry.product.description,
      images: entry.product.images,
      image: entry.product.images[0]?.url ?? null,
      price: Number(entry.product.price),
      availability: !active
        ? 'unavailable'
        : stock > 0
          ? 'in_stock'
          : 'out_of_stock',
      inStock: active && stock > 0,
      stock,
      status: entry.product.status,
      seller: entry.product.business.name,
      sellerSlug: entry.product.business.slug,
      category: entry.product.category.name,
      categoryId: entry.product.category.slug,
      createdAt: entry.createdAt,
    };
  }

  async getWishlist(userId: string) {
    const customerId = await this.getCustomerProfileId(userId);
    const entries = await this.prisma.wishlistEntry.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
            inventory: true,
            business: {
              include: {
                seller: {
                  include: {
                    user: { select: { status: true } },
                  },
                },
              },
            },
            category: true,
          },
        },
      },
    });
    const canAccessElite = await this.eliteAccess.canAccess(userId);
    return entries
      .filter(
        (entry) =>
          canAccessElite ||
          !isLuxuryProductMetadata(entry.product.sellerMetadata),
      )
      .map((entry) => this.toWishlistItem(entry));
  }

  async addWishlistItem(userId: string, productId: string) {
    const customerId = await this.getCustomerProfileId(userId);
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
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
      },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        inventory: true,
        business: {
          include: {
            seller: {
              include: {
                user: { select: { status: true } },
              },
            },
          },
        },
        category: true,
      },
    });
    if (!product) {
      throw new NotFoundException('Product not found or unavailable.');
    }
    await this.eliteAccess.assertProductAccess(userId, product.sellerMetadata);

    try {
      const entry = await this.prisma.wishlistEntry.create({
        data: { customerId, productId },
        include: {
          product: {
            include: {
              images: { orderBy: { sortOrder: 'asc' } },
              inventory: true,
              business: {
                include: {
                  seller: {
                    include: {
                      user: { select: { status: true } },
                    },
                  },
                },
              },
              category: true,
            },
          },
        },
      });
      return this.toWishlistItem(entry);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Product is already in your wishlist.');
      }
      throw error;
    }
  }

  async removeWishlistItem(userId: string, productId: string): Promise<void> {
    const customerId = await this.getCustomerProfileId(userId);
    await this.prisma.wishlistEntry.deleteMany({
      where: { customerId, productId },
    });
  }

  async getProfile(userId: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: { include: { role: true } },
        addresses: { orderBy: { id: 'asc' } },
      },
    });
    if (!user || !user.roles.some(({ role }) => role.name === 'CUSTOMER')) {
      throw new ForbiddenException('A customer account is required.');
    }
    return this.mapProfile(user);
  }

  async getShoppingPreferences(userId: string) {
    const profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
      select: {
        shoppingMode: true,
        eliteMembershipStatus: true,
        eliteActivatedAt: true,
      },
    });
    if (!profile) {
      throw new ForbiddenException('A customer account is required.');
    }
    return { ...profile, accessMode: getEliteAccessMode() };
  }

  async updateShoppingPreferences(
    userId: string,
    shoppingMode: CustomerShoppingMode,
  ) {
    const profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
      select: { id: true, eliteMembershipStatus: true },
    });
    if (!profile) {
      throw new ForbiddenException('A customer account is required.');
    }
    if (
      shoppingMode === CustomerShoppingMode.LUXURY &&
      getEliteAccessMode() === 'RESTRICTED' &&
      profile.eliteMembershipStatus !== EliteMembershipStatus.ACTIVE
    ) {
      throw new ForbiddenException(
        'Active DailyMrt Elite access is required for Luxury Shopping.',
      );
    }
    const updated = await this.prisma.customerProfile.update({
      where: { id: profile.id },
      data: { shoppingMode },
      select: {
        shoppingMode: true,
        eliteMembershipStatus: true,
        eliteActivatedAt: true,
      },
    });
    return { ...updated, accessMode: getEliteAccessMode() };
  }

  async activateEliteMembership(userId: string) {
    const profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
      select: { id: true, eliteMembershipStatus: true },
    });
    if (!profile) {
      throw new ForbiddenException('A customer account is required.');
    }
    if (profile.eliteMembershipStatus === EliteMembershipStatus.SUSPENDED) {
      throw new ForbiddenException(
        'Your DailyMrt Elite membership is suspended. Contact customer support.',
      );
    }
    const status =
      getEliteAccessMode() === 'OPEN'
        ? EliteMembershipStatus.ACTIVE
        : profile.eliteMembershipStatus === EliteMembershipStatus.ACTIVE
          ? EliteMembershipStatus.ACTIVE
          : EliteMembershipStatus.PENDING_APPROVAL;
    const updated = await this.prisma.customerProfile.update({
      where: { id: profile.id },
      data: {
        eliteMembershipStatus: status,
        eliteActivatedAt:
          status === EliteMembershipStatus.ACTIVE ? new Date() : null,
      },
      select: {
        shoppingMode: true,
        eliteMembershipStatus: true,
        eliteActivatedAt: true,
      },
    });
    return { ...updated, accessMode: getEliteAccessMode() };
  }

  async updateProfile(
    userId: string,
    input: UpdateCustomerProfileDto,
  ): Promise<AuthUser> {
    const current = await this.getProfile(userId);
    const email = input.email?.trim().toLowerCase() ?? current.email;
    const name = input.name?.trim() ?? current.name;
    const phoneNumber = input.phoneNumber ?? current.phoneNumber ?? '';
    if (!name) {
      throw new UnprocessableEntityException('Full name is required.');
    }

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        if (email !== current.email) {
          const challenge = await tx.emailVerificationChallenge.findUnique({
            where: { email },
          });
          if (!challenge?.verifiedAt || challenge.expiresAt <= new Date()) {
            throw new UnprocessableEntityException(
              'Verify the new email address before saving it.',
            );
          }
        }

        const user = await tx.user.update({
          where: { id: userId },
          data: {
            name,
            email,
            phone: phoneNumber,
            ...(input.dateOfBirth !== undefined
              ? {
                  dateOfBirth: input.dateOfBirth
                    ? new Date(input.dateOfBirth)
                    : null,
                }
              : {}),
            ...(email !== current.email ? { emailVerified: true } : {}),
          },
          include: {
            roles: { include: { role: true } },
            addresses: { orderBy: { id: 'asc' } },
          },
        });

        if (email !== current.email) {
          await tx.emailVerificationChallenge.delete({ where: { email } });
        }
        return user;
      });
      return this.mapProfile(updated);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }
      throw error;
    }
  }

  async changePassword(
    userId: string,
    input: ChangeCustomerPasswordDto,
  ): Promise<{ message: string }> {
    if (input.newPassword !== input.confirmPassword) {
      throw new UnprocessableEntityException(
        'New password and confirmation do not match.',
      );
    }

    const strongPassword =
      input.newPassword.length >= 8 &&
      input.newPassword.length <= 128 &&
      /[a-z]/.test(input.newPassword) &&
      /[A-Z]/.test(input.newPassword) &&
      /\d/.test(input.newPassword) &&
      /[^A-Za-z0-9]/.test(input.newPassword);
    if (!strongPassword) {
      throw new BadRequestException('Please choose a stronger password.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: true } } },
    });
    if (!user || !user.roles.some(({ role }) => role.name === 'CUSTOMER')) {
      throw new ForbiddenException('A customer account is required.');
    }
    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException('This account is not active.');
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      input.currentPassword,
    );
    if (!passwordMatches) {
      throw new UnprocessableEntityException(
        'The current password you entered is incorrect.',
      );
    }

    if (await argon2.verify(user.passwordHash, input.newPassword)) {
      throw new BadRequestException(
        'The new password must be different from the current password.',
      );
    }

    const passwordHash = await argon2.hash(input.newPassword, {
      type: argon2.argon2id,
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash },
      });
      await tx.refreshToken.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    });

    return { message: 'Your password has been changed successfully.' };
  }

  async deactivateAccount(
    userId: string,
    input: DeactivateCustomerAccountDto,
  ): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        status: true,
        passwordHash: true,
        roles: { select: { role: { select: { name: true } } } },
      },
    });
    if (!user || !user.roles.some(({ role }) => role.name === 'CUSTOMER')) {
      throw new ForbiddenException('A customer account is required.');
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new ConflictException('This account is already deactivated.');
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      input.currentPassword,
    );
    if (!passwordMatches) {
      throw new UnprocessableEntityException(
        'The current password you entered is incorrect.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: {
          id: userId,
          status: UserStatus.ACTIVE,
          roles: { some: { role: { name: 'CUSTOMER' } } },
        },
        data: { status: UserStatus.INACTIVE },
      });
      if (updated.count !== 1) {
        throw new ConflictException('This account is already deactivated.');
      }

      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    return { message: 'Your account has been deactivated.' };
  }

  async deleteAccount(
    userId: string,
    input: DeleteCustomerAccountDto,
  ): Promise<{ message: string }> {
    if (input.confirmation !== 'DELETE') {
      throw new BadRequestException(
        'Type DELETE to confirm permanent account deletion.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        status: true,
        passwordHash: true,
        roles: { select: { role: { select: { name: true } } } },
        customerProfile: { select: { id: true } },
      },
    });
    if (!user || !user.roles.some(({ role }) => role.name === 'CUSTOMER')) {
      throw new ForbiddenException('A customer account is required.');
    }
    if (user.roles.length !== 1) {
      throw new ConflictException(
        'Accounts with multiple roles cannot be deleted through customer settings.',
      );
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new ConflictException('This account is already inactive.');
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      input.currentPassword,
    );
    if (!passwordMatches) {
      throw new UnprocessableEntityException(
        'The current password you entered is incorrect.',
      );
    }

    const deletedEmail = `deleted+${randomUUID()}@deleted.invalid`;
    const replacementPasswordHash = await argon2.hash(
      randomBytes(32).toString('base64url'),
      { type: argon2.argon2id },
    );

    await this.prisma.$transaction(async (tx) => {
      const anonymized = await tx.user.updateMany({
        where: {
          id: userId,
          email: user.email,
          status: UserStatus.ACTIVE,
          passwordHash: user.passwordHash,
          roles: { some: { role: { name: 'CUSTOMER' } } },
        },
        data: {
          name: 'Deleted customer',
          email: deletedEmail,
          emailVerified: false,
          phone: null,
          dateOfBirth: null,
          passwordHash: replacementPasswordHash,
          status: UserStatus.INACTIVE,
        },
      });
      if (anonymized.count !== 1) {
        throw new ConflictException(
          'This account has changed and could not be deleted. Please sign in again.',
        );
      }

      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.emailVerificationChallenge.deleteMany({
        where: { email: user.email },
      });
      await tx.notification.deleteMany({ where: { userId } });
      await tx.virtualTryOnRequest.deleteMany({
        where: { customerId: userId },
      });
      await tx.review.updateMany({
        where: { customerId: userId },
        data: { text: null },
      });
      await tx.complaint.updateMany({
        where: { customerId: userId },
        data: {
          subject: 'Customer details redacted',
          message: 'Complaint details redacted following account deletion.',
          resolution: null,
        },
      });
      await tx.userRole.deleteMany({
        where: { userId, role: { name: 'CUSTOMER' } },
      });

      if (user.customerProfile) {
        await tx.cart.deleteMany({
          where: { customerId: user.customerProfile.id },
        });
        await tx.wishlistEntry.deleteMany({
          where: { customerId: user.customerProfile.id },
        });
      }

      const addresses = await tx.address.findMany({
        where: { userId },
        select: { id: true, orders: { select: { id: true } } },
      });
      const unlinkedAddressIds = addresses
        .filter((address) => address.orders.length === 0)
        .map((address) => address.id);
      if (unlinkedAddressIds.length > 0) {
        await tx.address.deleteMany({
          where: { userId, id: { in: unlinkedAddressIds } },
        });
      }
    });

    return {
      message:
        'Your account has been permanently deleted. Order, payment, refund, and audit records are retained.',
    };
  }

  async listAddresses(userId: string): Promise<CustomerAddress[]> {
    const profile = await this.getProfile(userId);
    return profile.addresses ?? [];
  }

  async createAddress(
    userId: string,
    input: CustomerAddressDto,
  ): Promise<CustomerAddress> {
    await this.getProfile(userId);
    const address = await this.prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }
      return tx.address.create({
        data: {
          userId,
          label: input.label || 'Other',
          line1: input.house.trim(),
          line2: input.street.trim(),
          landmark: input.landmark?.trim() || null,
          city: input.city.trim(),
          state: input.state.trim(),
          postalCode: input.pinCode,
          isDefault: Boolean(input.isDefault),
        },
      });
    });
    return this.mapAddress(address);
  }

  async updateAddress(
    userId: string,
    addressId: string,
    input: CustomerAddressDto,
  ): Promise<CustomerAddress> {
    const address = await this.prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!address) {
      throw new NotFoundException('Delivery address not found.');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true, id: { not: addressId } },
          data: { isDefault: false },
        });
      }
      return tx.address.update({
        where: { id: addressId },
        data: {
          label: input.label || 'Other',
          line1: input.house.trim(),
          line2: input.street.trim(),
          landmark: input.landmark?.trim() || null,
          city: input.city.trim(),
          state: input.state.trim(),
          postalCode: input.pinCode,
          isDefault: Boolean(input.isDefault),
        },
      });
    });
    return this.mapAddress(updated);
  }

  async deleteAddress(userId: string, addressId: string): Promise<void> {
    const address = await this.prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!address) {
      throw new NotFoundException('Delivery address not found.');
    }
    await this.prisma.address.delete({ where: { id: addressId } });
  }

  private mapProfile(user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    dateOfBirth: Date | null;
    emailVerified: boolean;
    status: string;
    roles: { role: { name: string } }[];
    addresses: {
      id: string;
      line1: string;
      line2: string | null;
      landmark: string | null;
      city: string;
      state: string;
      postalCode: string;
      label?: string | null;
      isDefault?: boolean;
    }[];
  }): AuthUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: 'customer',
      status: user.status.toLowerCase(),
      emailVerified: user.emailVerified,
      phoneNumber: user.phone ?? '',
      dateOfBirth: user.dateOfBirth?.toISOString().slice(0, 10) ?? null,
      addresses: user.addresses.map((address) => this.mapAddress(address)),
    };
  }

  private mapAddress(address: {
    id: string;
    line1: string;
    line2: string | null;
    landmark: string | null;
    city: string;
    state: string;
    postalCode: string;
    label?: string | null;
    isDefault?: boolean;
  }): CustomerAddress {
    return {
      id: address.id,
      house: address.line1,
      street: address.line2 ?? '',
      landmark: address.landmark ?? '',
      city: address.city,
      state: address.state,
      pinCode: address.postalCode,
      label: address.label ?? 'Other',
      isDefault: Boolean(address.isDefault),
    };
  }
}
