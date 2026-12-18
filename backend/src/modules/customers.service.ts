import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import type { AuthUser, CustomerAddress } from './auth/auth-user.interface';
import { CustomerAddressDto } from './dto/customer-address.dto';
import { UpdateCustomerProfileDto } from './dto/update-customer-profile.dto';
import { ChangeCustomerPasswordDto } from './dto/change-customer-password.dto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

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
              ? { dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null }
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
      input.newPassword.length >= 8
      && input.newPassword.length <= 128
      && /[a-z]/.test(input.newPassword)
      && /[A-Z]/.test(input.newPassword)
      && /\d/.test(input.newPassword)
      && /[^A-Za-z0-9]/.test(input.newPassword);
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
