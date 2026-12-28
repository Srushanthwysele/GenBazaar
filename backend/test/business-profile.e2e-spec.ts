import { ValidationPipe } from '@nestjs/common';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  AdminRole,
  BusinessActivationStatus,
  BusinessStatus,
  VerificationStatus,
} from '@prisma/client';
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
  activationStatus: string;
  activationReviewReason: string | null;
  activationRequestedAt: string | null;
  activationReviewedAt: string | null;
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

  it('completes business request, Admin review, seller product activation, and catalogue publication', async () => {
    const { user, accessToken } = await createSeller();
    const suffix = randomUUID();
    const category = await prisma.category.create({
      data: {
        name: `Activation category ${suffix}`,
        slug: `activation-category-${suffix}`,
        active: true,
      },
    });
    const profileResponse = await request(app.getHttpServer())
      .post('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        shopName: 'Synthetic activation shop',
        businessType: 'individual',
        description: 'Complete synthetic profile for activation verification.',
        categoryIds: [category.id],
        addressLine: '5 Test Avenue',
        city: 'Test City',
        state: 'Test State',
        postalCode: '500001',
        email: user.email,
        ownerPhone: user.phone,
      })
      .expect(201);
    const profile = bodyAs<BusinessProfileResponse>(profileResponse.body);
    const businessId = profile.id;

    await request(app.getHttpServer())
      .post('/api/v1/businesses/me/activation-request')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400)
      .expect(({ body }) => {
        expect(body.message).toContain('Seller verification status is pending');
      });

    await prisma.sellerProfile.update({
      where: { userId: user.id },
      data: { verificationStatus: VerificationStatus.APPROVED },
    });
    await prisma.businessDocument.createMany({
      data: ['pan', 'photo_id', 'address_proof', 'bank_proof', 'gst_enrolment'].map((type) => ({
        businessId,
        name: type,
        type,
        fileUrl: `/synthetic/${type}.pdf`,
        status: VerificationStatus.APPROVED,
        version: 1,
        reviewedAt: new Date(),
      })),
    });

    const productResponse = await request(app.getHttpServer())
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Synthetic activation product',
        description: 'A synthetic approved listing used for activation testing.',
        categoryId: category.id,
        price: 250,
        quantity: 3,
        images: [{ url: 'https://images.example.test/synthetic-product.jpg' }],
        submitForReview: true,
      })
      .expect(201);
    const product = bodyAs<{ id: string; status: string }>(productResponse.body);
    const productRow = await prisma.product.findUniqueOrThrow({
      where: { id: product.id },
      select: { updatedAt: true },
    });
    const adminRole = await prisma.role.upsert({
      where: { name: 'ADMIN' },
      update: {},
      create: { name: 'ADMIN' },
    });
    const admin = await prisma.user.create({
      data: {
        name: 'Synthetic verification admin',
        email: `activation-admin-${suffix}@example.test`,
        passwordHash: 'synthetic-only',
        roles: { create: { roleId: adminRole.id } },
        adminProfile: { create: { role: AdminRole.SUPER_ADMIN } },
      },
    });
    const adminToken = await jwt.signAsync({
      sub: admin.id,
      role: 'admin',
      type: 'access',
    });
    const operationsAdmin = await prisma.user.create({
      data: {
        name: 'Synthetic operations admin',
        email: `activation-ops-${suffix}@example.test`,
        passwordHash: 'synthetic-only',
        roles: { create: { roleId: adminRole.id } },
        adminProfile: { create: { role: AdminRole.OPERATIONS_ADMIN } },
      },
    });
    const operationsToken = await jwt.signAsync({
      sub: operationsAdmin.id,
      role: 'admin',
      type: 'access',
    });

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/products/${product.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'approved',
        expectedUpdatedAt: productRow.updatedAt.toISOString(),
      })
      .expect(200);
    const hiddenCatalogue = await request(app.getHttpServer())
      .get(`/api/v1/products?category=${category.slug}`)
      .expect(200);
    expect(bodyAs<{ items: Array<{ id: string }> }>(hiddenCatalogue.body).items)
      .not.toContainEqual(expect.objectContaining({ id: product.id }));

    await request(app.getHttpServer())
      .get('/api/v1/admin/business-activation-requests')
      .set('Authorization', `Bearer ${operationsToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/businesses/${businessId}/activation`)
      .set('Authorization', `Bearer ${operationsToken}`)
      .send({ decision: 'approve' })
      .expect(403);

    const submitted = await request(app.getHttpServer())
      .post('/api/v1/businesses/me/activation-request')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(201);
    expect(bodyAs<BusinessProfileResponse>(submitted.body)).toMatchObject({
      activationStatus: 'pending',
      businessStatus: 'draft',
    });
    await request(app.getHttpServer())
      .post('/api/v1/businesses/me/activation-request')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(409);
    await request(app.getHttpServer())
      .patch('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ description: 'Edit during review' })
      .expect(409);

    const queue = await request(app.getHttpServer())
      .get('/api/v1/admin/business-activation-requests')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(bodyAs<Array<{ id: string; seller: { verificationStatus: string }; documents: unknown[] }>>(queue.body))
      .toEqual(expect.arrayContaining([
        expect.objectContaining({
          id: businessId,
          seller: expect.objectContaining({ verificationStatus: 'approved' }),
          documents: expect.arrayContaining([
            expect.objectContaining({ type: 'pan', required: true, status: 'approved' }),
          ]),
        }),
      ]));

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/businesses/${businessId}/activation`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve' })
      .expect(200);
    await expect(prisma.business.findUniqueOrThrow({
      where: { id: businessId },
    })).resolves.toMatchObject({
      status: BusinessStatus.ACTIVE,
      activationStatus: BusinessActivationStatus.APPROVED,
      activationReviewedBy: admin.id,
    });

    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${product.id}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'inactive' })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${product.id}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'active' })
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('approved'));

    const freshToken = await jwt.signAsync({
      sub: user.id,
      role: 'seller',
      type: 'access',
    });
    const reloadedProfile = await request(app.getHttpServer())
      .get('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${freshToken}`)
      .expect(200);
    expect(bodyAs<BusinessProfileResponse>(reloadedProfile.body)).toMatchObject({
      activationStatus: 'active',
      businessStatus: 'active',
    });
    const publishedCatalogue = await request(app.getHttpServer())
      .get(`/api/v1/products?category=${category.slug}`)
      .expect(200);
    expect(bodyAs<{ items: Array<{ id: string }> }>(publishedCatalogue.body).items)
      .toContainEqual(expect.objectContaining({ id: product.id }));
  });

  it('allows a rejected business to correct its profile and resubmit', async () => {
    const { user, accessToken } = await createSeller();
    const suffix = randomUUID();
    const category = await prisma.category.create({
      data: {
        name: `Resubmission category ${suffix}`,
        slug: `resubmission-category-${suffix}`,
        active: true,
      },
    });
    const created = await request(app.getHttpServer())
      .post('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        shopName: 'Synthetic corrected shop',
        businessType: 'individual',
        description: 'Synthetic completed profile for rejection/resubmission.',
        categoryIds: [category.id],
        addressLine: '8 Test Avenue',
        city: 'Test City',
        state: 'Test State',
        postalCode: '500001',
        email: user.email,
        ownerPhone: user.phone,
      })
      .expect(201);
    const businessId = bodyAs<BusinessProfileResponse>(created.body).id;
    await prisma.sellerProfile.update({
      where: { userId: user.id },
      data: { verificationStatus: VerificationStatus.APPROVED },
    });

    const adminRole = await prisma.role.upsert({
      where: { name: 'ADMIN' },
      update: {},
      create: { name: 'ADMIN' },
    });
    const admin = await prisma.user.create({
      data: {
        name: 'Synthetic rejection admin',
        email: `rejection-admin-${suffix}@example.test`,
        passwordHash: 'synthetic-only',
        roles: { create: { roleId: adminRole.id } },
        adminProfile: { create: { role: AdminRole.SUPER_ADMIN } },
      },
    });
    const adminToken = await jwt.signAsync({
      sub: admin.id,
      role: 'admin',
      type: 'access',
    });

    await request(app.getHttpServer())
      .post('/api/v1/businesses/me/activation-request')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(201);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/businesses/${businessId}/activation`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'reject', reason: 'Correct the business address.' })
      .expect(200);
    const rejected = await request(app.getHttpServer())
      .get('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(bodyAs<BusinessProfileResponse>(rejected.body)).toMatchObject({
      businessStatus: 'draft',
      activationStatus: 'rejected',
      activationReviewReason: 'Correct the business address.',
    });

    await request(app.getHttpServer())
      .patch('/api/v1/businesses/me/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ addressLine: '9 Corrected Avenue' })
      .expect(200);
    const resubmitted = await request(app.getHttpServer())
      .post('/api/v1/businesses/me/activation-request')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(201);
    expect(bodyAs<BusinessProfileResponse>(resubmitted.body)).toMatchObject({
      activationStatus: 'pending',
      activationReviewReason: null,
    });
  });
});
