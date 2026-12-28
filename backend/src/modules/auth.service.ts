import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma, User } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomInt, randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { AuthUser } from './auth/auth-user.interface';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { isValidGstin } from './gstin';
import { getRegistrationPasswordError } from './password-validation';

interface TokenClaims {
  sub: string;
  role: AuthUser['role'];
  type: 'access' | 'refresh';
  jti?: string;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  tokenType: 'bearer';
  expiresIn: number;
  user: AuthUser;
}

const EMAIL_OTP_TTL_MS = 5 * 60 * 1000;
const EMAIL_OTP_RESEND_MS = 60 * 1000;
const EMAIL_OTP_MAX_ATTEMPTS = 5;

const userInclude = {
  roles: { include: { role: true } },
  adminProfile: true,
  sellerProfile: { include: { businesses: { take: 1 } } },
  addresses: true,
} satisfies Prisma.UserInclude;

type UserWithAuthRelations = Prisma.UserGetPayload<{
  include: typeof userInclude;
}>;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function isValidPngDataUrl(value: string): boolean {
  const match = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const image = Buffer.from(match[1], 'base64');
  return image.length >= 8
    && image.toString('base64') === match[1]
    && image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
}

function toSlug(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 150);
}

function parseDuration(value: string): number {
  const match = /^(\d+)(s|m|h|d)$/.exec(value);
  if (!match) {
    throw new Error(
      `Invalid token lifetime "${value}". Use a number followed by s, m, h, or d.`,
    );
  }
  const amount = Number(match[1]);
  const unitSeconds: Record<string, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
  };
  return amount * unitSeconds[match[2]];
}

@Injectable()
export class AuthService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly accessLifetime: string;
  private readonly refreshLifetime: string;
  private readonly accessLifetimeSeconds: number;
  private readonly emailApiKey: string;
  private readonly emailFrom: string;
  private readonly developmentOtpEnabled: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.accessSecret = this.requiredSecret(config, 'JWT_ACCESS_SECRET');
    this.refreshSecret = this.requiredSecret(config, 'JWT_REFRESH_SECRET');
    if (this.accessSecret === this.refreshSecret) {
      throw new Error(
        'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different.',
      );
    }

    this.accessLifetime = config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');
    this.refreshLifetime = config.get<string>('JWT_REFRESH_EXPIRES_IN', '30d');
    this.emailApiKey = config.get<string>('RESEND_API_KEY', '').trim();
    this.emailFrom = config.get<string>('EMAIL_FROM', '').trim();
    const nodeEnvironment = config.get<string>('NODE_ENV', process.env.NODE_ENV ?? 'development');
    this.developmentOtpEnabled =
      nodeEnvironment === 'development' || nodeEnvironment === 'test';
    this.accessLifetimeSeconds = parseDuration(this.accessLifetime);
    parseDuration(this.refreshLifetime);
  }

  async requestEmailVerification(emailInput: string) {
    if (!this.developmentOtpEnabled && (!this.emailApiKey || !this.emailFrom)) {
      throw new ServiceUnavailableException(
        'Email verification delivery is not configured. Contact the administrator.',
      );
    }

    const email = this.normalizeEmail(emailInput);
    const now = new Date();
    const existing = await this.prisma.emailVerificationChallenge.findUnique({
      where: { email },
    });

    if (existing && existing.resendAt > now) {
      throw new HttpException(
        'Please wait before requesting another email code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const challenge = {
      codeHash: await argon2.hash(code),
      expiresAt: new Date(now.getTime() + EMAIL_OTP_TTL_MS),
      resendAt: new Date(now.getTime() + EMAIL_OTP_RESEND_MS),
      attempts: 0,
      verifiedAt: null,
    };

    if (!this.developmentOtpEnabled) {
      const delivery = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.emailApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.emailFrom,
          to: [email],
          subject: 'Your DailyMrt verification code',
          text: `Your DailyMrt verification code is ${code}. It expires in 5 minutes. If you did not request this code, you can ignore this email.`,
          html: `<p>Your DailyMrt verification code is <strong>${code}</strong>.</p><p>It expires in 5 minutes. If you did not request this code, you can ignore this email.</p>`,
        }),
      });
      if (!delivery.ok) {
        throw new ServiceUnavailableException('We could not send the verification email. Please try again later.');
      }
    }

    await this.prisma.emailVerificationChallenge.upsert({
      where: { email },
      update: challenge,
      create: { email, ...challenge },
    });

    return {
      email,
      expiresAt: challenge.expiresAt.toISOString(),
      resendAt: challenge.resendAt.toISOString(),
      delivery: this.developmentOtpEnabled ? 'mock' : 'email',
      ...(this.developmentOtpEnabled ? { testCode: code } : {}),
    };
  }

  async verifyEmail(emailInput: string, code: string) {
    const email = this.normalizeEmail(emailInput);
    const challenge = await this.prisma.emailVerificationChallenge.findUnique({
      where: { email },
    });
    const now = new Date();

    if (!challenge || challenge.expiresAt <= now || challenge.verifiedAt) {
      throw new UnprocessableEntityException(
        'This email code is unavailable or expired. Request a new code.',
      );
    }
    if (challenge.attempts >= EMAIL_OTP_MAX_ATTEMPTS) {
      throw new HttpException(
        'Too many incorrect attempts. Request a new code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const matches = await argon2.verify(challenge.codeHash, code);
    if (!matches) {
      const attempts = await this.prisma.emailVerificationChallenge.update({
        where: { email },
        data: { attempts: { increment: 1 } },
      });
      if (attempts.attempts >= EMAIL_OTP_MAX_ATTEMPTS) {
        throw new HttpException(
          'Too many incorrect attempts. Request a new code.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      throw new UnprocessableEntityException('The email code is incorrect.');
    }

    await this.prisma.emailVerificationChallenge.update({
      where: { email },
      data: {
        verifiedAt: now,
        expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
      },
    });
    return { email, verifiedAt: now.toISOString() };
  }

  async getEmailVerificationStatus(emailInput: string) {
    const email = this.normalizeEmail(emailInput);
    const challenge = await this.prisma.emailVerificationChallenge.findUnique({
      where: { email },
      select: { verifiedAt: true, expiresAt: true },
    });
    const verified = Boolean(challenge?.verifiedAt && challenge.expiresAt > new Date());
    return {
      email,
      verified,
      verifiedAt: verified ? challenge!.verifiedAt!.toISOString() : null,
    };
  }

  async captureSellerSignature(userId: string, signatureReference: string, signatureData: string) {
    if (!signatureReference.trim() || !isValidPngDataUrl(signatureData)) {
      throw new UnprocessableEntityException('A PNG signature capture is required.');
    }
    const seller = await this.prisma.sellerProfile.findUnique({ where: { userId } });
    if (!seller) throw new UnprocessableEntityException('Seller profile was not found.');
    await this.prisma.sellerProfile.update({
      where: { userId },
      data: {
        signatureStatus: 'PROTOTYPE',
        signatureReference,
        signatureData,
        signatureCapturedAt: new Date(),
      },
    });
    return { signatureReference, signatureStatus: 'PROTOTYPE' };
  }

  async register(input: RegisterDto): Promise<AuthResult> {
    const email = this.normalizeEmail(input.email);
    const name = input.name.trim();
    if (!name) {
      throw new UnprocessableEntityException('Name cannot be blank.');
    }
    const passwordError = getRegistrationPasswordError(
      input.password,
      input.confirmPassword,
    );
    if (passwordError) {
      throw new UnprocessableEntityException(passwordError);
    }
    if (input.policyAccepted !== true) {
      throw new UnprocessableEntityException(
        'Accept the Terms and Conditions and Privacy Policy before creating an account.',
      );
    }

    if (input.role === 'seller') {
      const allowedProductTypes = new Set(['food', 'electronics', 'beauty', 'general', 'healthcare']);
      if (!input.selectedProductTypes?.length || input.selectedProductTypes.some((category) => !allowedProductTypes.has(category))) {
        throw new UnprocessableEntityException('Choose at least one supported product category.');
      }
      const subcategories = input.selectedSubcategories ?? {};
      const sellerSubcategoryOptions: Record<string, string[]> = {
        food: ['Grocery and staples', 'Fruits and vegetables', 'Packaged foods', 'Snacks and beverages', 'Homemade food products', 'Bakery products', 'Dairy products', 'Spices and dry fruits'],
        electronics: ['Mobile accessories', 'Computers and accessories', 'Home appliances', 'Kitchen appliances', 'Electrical products', 'Electronic gadgets'],
        beauty: ['Skincare', 'Haircare', 'Makeup', 'Fragrances', 'Bath and body care', 'Personal care products', 'Beauty accessories'],
        general: ["Men's fashion", "Women's fashion", "Kids' fashion", 'Footwear', 'Jewellery and accessories', 'Handmade products', 'Home and living', 'Stationery', 'Gifts', 'Sports accessories', 'Other products'],
      };
      if (Object.keys(subcategories).some((category) => !input.selectedProductTypes?.includes(category))) {
        throw new UnprocessableEntityException('Choose subcategories only for selected seller categories.');
      }
      if (Object.entries(subcategories).some(([category, values]) => !Array.isArray(values) || values.length > 30 || values.some((value) => typeof value !== 'string' || !sellerSubcategoryOptions[category]?.includes(value)))) {
        throw new UnprocessableEntityException('Seller subcategory selections are invalid.');
      }
      if (Object.entries(sellerSubcategoryOptions).some(([category]) => input.selectedProductTypes?.includes(category) && !subcategories[category]?.length)) {
        throw new UnprocessableEntityException('Choose at least one subcategory for each selected seller category.');
      }
      if (
        !input.sellerChecklistAcknowledged ||
        !input.sellerDeclarationAccepted ||
        !input.sellerAuthorised ||
        !input.eSignConsent
      ) {
        throw new UnprocessableEntityException(
          'Seller declarations must be accepted.',
        );
      }
      if (
        input.agreementAcceptance?.version !== 'demo-v1' ||
        typeof input.agreementAcceptance.acceptedAt !== 'string' ||
        !input.agreementAcceptance.acceptedAt ||
        Number.isNaN(Date.parse(input.agreementAcceptance.acceptedAt))
      ) {
        throw new UnprocessableEntityException(
          'Accept the current Seller Agreement before registering.',
        );
      }
      if (
        !input.signatureReference?.trim() ||
        !isValidPngDataUrl(input.signatureData ?? '')
      ) {
        throw new UnprocessableEntityException(
          'A PNG signature capture is required before registering.',
        );
      }
      if (input.gstStatus === 'gst_registered' && !isValidGstin(input.gstNumber ?? '')) {
        throw new UnprocessableEntityException('Enter a valid GSTIN for a GST-registered seller.');
      }
      if (input.gstStatus === 'gst_enrolment' && !input.gstEligibilityConfirmed) {
        throw new UnprocessableEntityException('Confirm GST enrolment eligibility before submitting.');
      }
      if (input.selectedProductTypes?.includes('healthcare')) {
        if (!input.selectedHealthTypes?.length || !input.healthBusinessType) {
          throw new UnprocessableEntityException('Choose Health & Wellness products and a business type.');
        }
        if (!input.healthLegalDeclaration || !input.restrictedDrugDeclaration) {
          throw new UnprocessableEntityException('Accept the Health & Wellness product restrictions before submitting.');
        }
      }
    }

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const verification = await tx.emailVerificationChallenge.findUnique({
          where: { email },
        });
        const now = new Date();
        if (!verification?.verifiedAt || verification.expiresAt <= now) {
          throw new UnprocessableEntityException(
            'Verify your email address before creating an account.',
          );
        }

        const role = await tx.role.upsert({
          where: { name: input.role.toUpperCase() },
          update: {},
          create: { name: input.role.toUpperCase() },
        });
        const passwordHash = await argon2.hash(input.password, {
          type: argon2.argon2id,
        });
        const user = await tx.user.create({
          data: {
            name,
            email,
            phone: input.phoneNumber,
            ...(input.role === 'customer' && input.dateOfBirth
              ? { dateOfBirth: new Date(input.dateOfBirth) }
              : {}),
            emailVerified: true,
            passwordHash,
            roles: { create: { roleId: role.id } },
            ...(input.role === 'customer'
              ? { customerProfile: { create: {} } }
              : {
                  sellerProfile: {
                    create: {
                      sellerType: input.sellerType,
                      selectedProductTypes: input.selectedProductTypes ?? [],
                      selectedSubcategories: input.selectedSubcategories ?? {},
                      selectedHealthTypes: input.selectedHealthTypes ?? [],
                      conditionalIds: input.conditionalIds ?? [],
                      gstStatus: input.gstStatus,
                      gstNumber: input.gstStatus === 'gst_registered'
                        ? input.gstNumber?.trim().toUpperCase()
                        : undefined,
                      gstEligibilityConfirmed: input.gstEligibilityConfirmed ?? false,
                      healthBusinessType: input.healthBusinessType,
                      healthLegalDeclaration: input.healthLegalDeclaration ?? false,
                      restrictedDrugDeclaration: input.restrictedDrugDeclaration ?? false,
                      sellerChecklistAcknowledged: input.sellerChecklistAcknowledged ?? false,
                      sellerDeclarationAccepted: input.sellerDeclarationAccepted ?? false,
                      sellerAuthorised: input.sellerAuthorised ?? false,
                      eSignConsent: input.eSignConsent ?? false,
                      agreementVersion: input.agreementAcceptance?.version,
                      agreementAcceptedAt:
                        input.agreementAcceptance?.acceptedAt,
                      signatureStatus: input.signatureData ? 'PROTOTYPE' : 'NOT_STARTED',
                      signatureReference: input.signatureReference,
                      signatureData: input.signatureData,
                      signatureCapturedAt: input.signatureData ? new Date() : undefined,
                      verificationStatus: 'PENDING',
                      businesses: {
                        create: {
                          name: input.businessName!.trim(),
                          slug: `${toSlug(input.businessName!)}-${randomUUID().slice(0, 8)}`,
                          status: 'DRAFT',
                        },
                      },
                    },
                  },
                }),
          },
          include: userInclude,
        });

        await tx.emailVerificationChallenge.delete({ where: { email } });
        return user;
      });

      return this.issueTokens(user, input.role);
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

  async resetPassword(input: ResetPasswordDto): Promise<{ message: string }> {
    const email = this.normalizeEmail(input.email);
    const passwordError = getRegistrationPasswordError(input.password, input.confirmPassword);
    if (passwordError) throw new UnprocessableEntityException(passwordError);

    const challenge = await this.prisma.emailVerificationChallenge.findUnique({
      where: { email },
    });
    const now = new Date();
    if (!challenge?.verifiedAt || challenge.expiresAt <= now) {
      throw new UnprocessableEntityException(
        'Verify your email address with a current code before resetting your password.',
      );
    }

    const user = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) {
      await this.prisma.emailVerificationChallenge.delete({ where: { email } });
      return { message: 'If an account exists for this email, its password has been updated.' };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: await argon2.hash(input.password, { type: argon2.argon2id }) },
      });
      await tx.refreshToken.deleteMany({ where: { userId: user.id } });
      await tx.emailVerificationChallenge.delete({ where: { email } });
    });
    return { message: 'Your password has been reset. You can now sign in.' };
  }

  async login(input: LoginDto): Promise<AuthResult> {
    const email = this.normalizeEmail(input.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: userInclude,
    });
    const roleName = input.role.toUpperCase();
    const hasRole =
      user?.roles.some(({ role }) => role.name === roleName) ?? false;
    const validPassword =
      user !== null && (await argon2.verify(user.passwordHash, input.password));

    if (user && hasRole && validPassword && !user.emailVerified) {
      throw new UnauthorizedException('Verify your email address before signing in.');
    }
    if (!user || !hasRole || !validPassword || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    return this.issueTokens(user, input.role);
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    const payload = await this.verifyToken(
      refreshToken,
      this.refreshSecret,
      'refresh',
    );
    if (!payload.jti) {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: userInclude,
    });
    const hasRole =
      user?.roles.some(
        ({ role }) => role.name === payload.role.toUpperCase(),
      ) ?? false;
    if (!user || !hasRole || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Your session is no longer valid.');
    }

    const nextId = randomUUID();
    const nextRefreshToken = await this.createToken(
      user.id,
      payload.role,
      'refresh',
      nextId,
    );
    const nextExpiresAt = this.expiryDate(this.refreshLifetime);
    const updated = await this.prisma.$transaction(async (tx) => {
      const current = await tx.refreshToken.updateMany({
        where: {
          id: payload.jti,
          userId: user.id,
          tokenHash: hashToken(refreshToken),
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { revokedAt: new Date() },
      });
      if (current.count !== 1) return false;
      await tx.refreshToken.create({
        data: {
          id: nextId,
          userId: user.id,
          tokenHash: hashToken(nextRefreshToken),
          expiresAt: nextExpiresAt,
        },
      });
      return true;
    });

    if (!updated) {
      throw new UnauthorizedException(
        'Refresh token has already been used or revoked.',
      );
    }
    const accessToken = await this.createToken(user.id, payload.role, 'access');
    return {
      accessToken,
      refreshToken: nextRefreshToken,
      tokenType: 'bearer',
      expiresIn: this.accessLifetimeSeconds,
      user: this.toAuthUser(user, payload.role),
    };
  }

  async logout(refreshToken: string): Promise<void> {
    let payload: TokenClaims;
    try {
      payload = await this.verifyToken(
        refreshToken,
        this.refreshSecret,
        'refresh',
      );
    } catch {
      return;
    }
    if (!payload.jti) return;
    await this.prisma.refreshToken.updateMany({
      where: {
        id: payload.jti,
        userId: payload.sub,
        tokenHash: hashToken(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(
    user: UserWithAuthRelations,
    role: AuthUser['role'],
  ): Promise<AuthResult> {
    const refreshTokenId = randomUUID();
    const [accessToken, refreshToken] = await Promise.all([
      this.createToken(user.id, role, 'access'),
      this.createToken(user.id, role, 'refresh', refreshTokenId),
    ]);

    await this.prisma.refreshToken.create({
      data: {
        id: refreshTokenId,
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: this.expiryDate(this.refreshLifetime),
      },
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'bearer',
      expiresIn: this.accessLifetimeSeconds,
      user: this.toAuthUser(user, role),
    };
  }

  private async createToken(
    subject: string,
    role: AuthUser['role'],
    type: TokenClaims['type'],
    tokenId?: string,
  ): Promise<string> {
    const payload: TokenClaims = {
      sub: subject,
      role,
      type,
      ...(tokenId ? { jti: tokenId } : {}),
    };
    return this.jwt.signAsync(payload, {
      secret: type === 'access' ? this.accessSecret : this.refreshSecret,
      algorithm: 'HS256',
      expiresIn: parseDuration(
        type === 'access' ? this.accessLifetime : this.refreshLifetime,
      ),
    });
  }

  private async verifyToken(
    token: string,
    secret: string,
    expectedType: TokenClaims['type'],
  ): Promise<TokenClaims> {
    try {
      const payload = await this.jwt.verifyAsync<TokenClaims>(token, {
        secret,
        algorithms: ['HS256'],
      });
      if (payload.type !== expectedType || !payload.sub || !payload.role) {
        throw new UnauthorizedException('Invalid token.');
      }
      return payload;
    } catch {
      throw new UnauthorizedException('Invalid or expired token.');
    }
  }

  private toAuthUser(
    user: UserWithAuthRelations,
    role: AuthUser['role'],
  ): AuthUser {
    const profile = user.sellerProfile;
    const business = profile?.businesses[0];
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role,
      status: user.status.toLowerCase(),
      emailVerified: user.emailVerified,
      ...(role === 'customer'
        ? {
            addresses: (user.addresses ?? []).map((address) => ({
              id: address.id,
              house: address.line1,
              street: address.line2 ?? '',
              landmark: address.landmark ?? '',
              city: address.city,
              state: address.state,
              pinCode: address.postalCode,
            })),
          }
        : {}),
      ...(role === 'customer' || role === 'seller'
        ? { phoneNumber: user.phone ?? '' }
        : {}),
      ...(role === 'customer'
        ? { dateOfBirth: user.dateOfBirth?.toISOString().slice(0, 10) ?? null }
        : {}),
      ...(role === 'seller'
        ? {
            businessName: business?.name,
            sellerType: profile?.sellerType,
            selectedProductTypes: profile?.selectedProductTypes ?? [],
            selectedSubcategories: profile?.selectedSubcategories ?? {},
            signatureStatus: profile?.signatureStatus ?? 'NOT_STARTED',
            verificationStatus:
              profile?.verificationStatus.toLowerCase() ?? 'not_submitted',
          }
        : {}),
      ...(role === 'admin'
        ? { adminRole: user.adminProfile?.role.toLowerCase() }
        : {}),
    };
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private requiredSecret(config: ConfigService, name: string): string {
    const secret = config.getOrThrow<string>(name);
    if (secret.length < 32) {
      throw new Error(`${name} must be at least 32 characters long.`);
    }
    return secret;
  }

  private expiryDate(lifetime: string): Date {
    return new Date(Date.now() + parseDuration(lifetime) * 1000);
  }
}
