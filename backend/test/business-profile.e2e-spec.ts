import { ValidationPipe } from '@nestjs/common';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { VerificationStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { BusinessesService } from '../src/modules/businesses.service';

const databaseUrl = process.env.BUSINESS_PROFILE_TEST_DATABASE_URL;
const describeWithDisposablePostgres = databaseUrl ? describe : describe.skip;

type BusinessProfileResponse = {
  id: string;
  businessStatus: string;
  categoryIds: string[];
  completion: { percent: number; isComplete: boolean };
  shopName: string;
  description: string;
  addressLine: string;
  openingHours: Record<string, unknown> | null;
};

function bodyAs<T>(value: unknown): T {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Expected a business profile response object.');
  }
  return value as T;
}

describeWithDisposablePostgres('seller business profile persistence', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let businesses: BusinessesService;
  let jwt: JwtService;

  beforeAll(async () => {
    if (!databaseUrl) return;
    const host = new URL(databaseUrl).hostname;
    const database = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
    if (
      !['localhost', '127.0.0.1', '::1'].includes(host) ||
      database !== 'genbazaar_seller_test' ||
      process.env.DATABASE_URL !== databaseUrl ||
      process.env.NODE_ENV !== 'test'
    ) {
      throw new Error(
        'Business profile E2E tests require DATABASE_URL and BUSINESS_PROFILE_TEST_DATABASE_URL to match the local genbazaar_seller_test database in test mode.',
      );
    }

    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);
    businesses = app.get(BusinessesService);
    jwt = app.get(JwtService);
  });

  afterAll(async () => {
    await app?.close();
  });

  async function createSeller() {
    const suffix = randomUUID();
    const role = await prisma.role.upsert({
      where: { name: 'SELLER' },
      update: {},
      create: { name: 'SELLER' },
    });
    const user = await prisma.user.create({
      data: {
        name: 'Synthetic profile seller',
        email: `profile-seller-${suffix}@example.test`,
        phone: '+919876543210',
        passwordHash: 'synthetic-only',
        roles: { create: { roleId: role.id } },
        sellerProfile: {
          create: {
            sellerType: 'individual',
            verificationStatus: VerificationStatus.PENDING,
          },
        },
      },
    });
    const accessToken = await jwt.signAsync({
      sub: user.id,
      role: 'seller',
      type: 'access',
    });
    return { user, accessToken };
  }

  it('creates, partially updates, and reloads a seller-owned profile without changing status', async () => {
    const { user, accessToken } = await createSeller();
    const suffix = randomUUID();
    const category = await prisma.category.create({
      data: {
        name: `Synthetic profile category ${suffix}`,
        slug: `synthetic-profile-category-${suffix}`,
      },
    });

    const createdResponse = await request(app.getHttpServer())
      .post('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        shopName: 'Synthetic persisted shop',
        businessType: 'individual',
        description: 'Synthetic profile description',
        categoryIds: [category.id],
        addressLine: '1 Synthetic Street',
        city: 'Synthetic City',
        state: 'Synthetic State',
        postalCode: '500001',
        email: user.email,
        ownerPhone: user.phone,
      })
      .expect(201);
    const created = bodyAs<BusinessProfileResponse>(createdResponse.body);

    expect(created.businessStatus).toBe('draft');
    expect(created.categoryIds).toEqual([category.id]);
    expect(created.completion).toMatchObject({
      percent: 100,
      isComplete: true,
    });

    await request(app.getHttpServer())
      .patch('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        description: 'Updated persistent description',
        openingHours: {
          monday: { closed: false, open: '09:00', close: '17:00' },
        },
      })
      .expect(200);

    const reloadedResponse = await request(app.getHttpServer())
      .get('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const reloaded = bodyAs<BusinessProfileResponse>(reloadedResponse.body);
    expect(reloaded).toMatchObject({
      shopName: 'Synthetic persisted shop',
      description: 'Updated persistent description',
      categoryIds: [category.id],
      addressLine: '1 Synthetic Street',
      openingHours: {
        monday: { closed: false, open: '09:00', close: '17:00' },
      },
      businessStatus: 'draft',
    });
  });

  it('prevents cross-seller access, duplicate profile creation, and inactive category selection', async () => {
    const { user: owner, accessToken: ownerToken } = await createSeller();
    const { accessToken: otherToken } = await createSeller();
    const profileResponse = await request(app.getHttpServer())
      .post('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ shopName: 'Owner-only business' })
      .expect(201);
    const profile = bodyAs<BusinessProfileResponse>(profileResponse.body);

    await request(app.getHttpServer())
      .get('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .patch('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ description: 'Intrusion' })
      .expect(404);
    await request(app.getHttpServer())
      .post('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ shopName: 'Duplicate business' })
      .expect(409);

    const suffix = randomUUID();
    const inactiveCategory = await prisma.category.create({
      data: {
        name: `Inactive profile category ${suffix}`,
        slug: `inactive-profile-category-${suffix}`,
        active: false,
      },
    });
    await request(app.getHttpServer())
      .patch('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ categoryIds: [inactiveCategory.id] })
      .expect(400);
    expect(await businesses.getProfile(owner.id)).toMatchObject({
      id: profile.id,
      categoryIds: [],
    });
  });

  it('requires authentication and rejects seller-controlled status changes', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/businesses/me/profile')
      .expect(401);

    const { accessToken } = await createSeller();
    await request(app.getHttpServer())
      .post('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ shopName: 'Invalid status business', status: 'ACTIVE' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ shopName: 'Invalid categories business', categoryIds: null })
      .expect(400);
  });
});
