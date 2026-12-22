import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../database/prisma.service';
import { AuthUser } from './auth-user.interface';

interface AccessTokenPayload {
  sub: string;
  role: string;
  type: 'access';
}

function mapStatus(status: string): string {
  return status === 'DRAFT' ? 'not_submitted' : status.toLowerCase();
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      algorithms: ['HS256'],
    });
  }

  async validate(payload: AccessTokenPayload): Promise<AuthUser> {
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid access token.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        roles: { include: { role: true } },
        adminProfile: true,
        sellerProfile: { include: { businesses: { take: 1 } } },
        addresses: true,
      },
    });

    const roleNames =
      user?.roles.map(({ role }) => role.name.toLowerCase()) ?? [];
    if (
      !user ||
      user.status !== 'ACTIVE' ||
      !roleNames.includes(payload.role)
    ) {
      throw new UnauthorizedException('Your session is no longer valid.');
    }

    const activeRole = payload.role as AuthUser['role'];
    const sellerProfile = user.sellerProfile;
    const business = sellerProfile?.businesses[0];
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: activeRole,
      status: mapStatus(user.status),
      emailVerified: user.emailVerified,
      ...(activeRole === 'customer'
        ? {
            addresses: user.addresses.map((address) => ({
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
      ...(activeRole === 'customer' || activeRole === 'seller'
        ? { phoneNumber: user.phone ?? '' }
        : {}),
      ...(activeRole === 'seller'
        ? {
            businessName: business?.name,
            sellerType: sellerProfile?.sellerType,
            selectedProductTypes: sellerProfile?.selectedProductTypes ?? [],
            verificationStatus: mapStatus(
              sellerProfile?.verificationStatus ?? 'DRAFT',
            ),
            signatureStatus: sellerProfile?.signatureStatus ?? 'NOT_STARTED',
          }
        : {}),
      ...(activeRole === 'admin'
        ? { adminRole: user.adminProfile?.role.toLowerCase() }
        : {}),
    };
  }
}
