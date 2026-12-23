import { ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import {
  AdminRole,
  BusinessStatus,
  ProductStatus,
  VerificationStatus,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { INITIAL_MAIN_CATEGORIES } from '../prisma/initial-categories';

function assertDisposableDatabase() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl || process.env.NODE_ENV !== 'test') {
    throw new Error(
      'Seller product E2E tests require an explicit disposable test database.',
    );
  }
  const url = new URL(rawUrl);
  const database = decodeURIComponent(url.pathname.replace(/^\//, ''));
  if (
    !['127.0.0.1', 'localhost', '::1'].includes(url.hostname) ||
    database !== 'genbazaar_seller_test'
  ) {
    throw new Error(
      'Seller product E2E tests are restricted to localhost/genbazaar_seller_test.',
    );
  }
}

type CategoryResponse = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  displayOrder: number;
  active: boolean;
};

type SellerProductResponse = {
  id: string;
  sellerId: string;
  name: string;
  description: string;
  price: number;
  status: string;
  productCode?: string;
  brand?: string;
  mrp?: number;
  categoryId?: string;
  category?: string;
  subcategory?: string | null;
  inventory?: {
    quantity: number;
    reserved: number;
    availableQuantity: number;
  };
  images?: Array<{ id?: string; url: string; altText?: string }>;
};

type CatalogueResponse = { items: SellerProductResponse[] };

function bodyAs<T>(value: unknown): T {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Expected an object or array in the HTTP response body.');
  }
  return value as T;
}

describe('Seller product APIs (disposable PostgreSQL)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let sellerId: string;
  let otherSellerId: string;
  let adminId: string;
  let categoryId: string;
  let inactiveCategoryId: string;
  let categoryName: string;
  let categorySlug: string;
  let sellerToken: string;
  let otherSellerToken: string;
  let adminToken: string;
  let productId: string;
  let productCode: string;
  let imageUrl: string;
  let mediaDirectory: string;
  let previousMediaDirectory: string | undefined;
  const createdProductIds: string[] = [];
  const createdCategoryIds: string[] = [];
  const initialCategoryIds = new Map<string, string>();
  let mobileCategoryId = '';
  let mobileSubcategoryId = '';

  beforeAll(async () => {
    assertDisposableDatabase();
    sellerId = randomUUID();
    otherSellerId = randomUUID();
    adminId = randomUUID();
    categorySlug = `seller-e2e-${randomUUID()}`;
    mediaDirectory = await mkdtemp(join(tmpdir(), 'genbazaar-product-images-'));
    previousMediaDirectory = process.env.PRODUCT_IMAGE_STORAGE_DIR;
    process.env.PRODUCT_IMAGE_STORAGE_DIR = mediaDirectory;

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

    await prisma.role.upsert({
      where: { name: 'SELLER' },
      update: {},
      create: { name: 'SELLER' },
    });
    const sellerRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'SELLER' },
      select: { id: true },
    });

    async function createSeller(id: string, label: string) {
      return prisma.user.create({
        data: {
          id,
          name: `${label} seller`,
          email: `${id}@example.test`,
          passwordHash: 'synthetic-e2e-password-hash',
          roles: { create: { roleId: sellerRole.id } },
          sellerProfile: {
            create: {
              verificationStatus: VerificationStatus.APPROVED,
              businesses: {
                create: {
                  name: `${label} shop`,
                  slug: `${label}-${id}`,
                  status: 'ACTIVE',
                },
              },
            },
          },
        },
      });
    }

    await createSeller(sellerId, 'owner');
    await createSeller(otherSellerId, 'other');
    await prisma.role.upsert({
      where: { name: 'ADMIN' },
      update: {},
      create: { name: 'ADMIN' },
    });
    const adminRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'ADMIN' },
      select: { id: true },
    });
    await prisma.user.create({
      data: {
        id: adminId,
        name: 'Synthetic category admin',
        email: `${adminId}@example.test`,
        passwordHash: 'synthetic-e2e-password-hash',
        roles: { create: { roleId: adminRole.id } },
        adminProfile: { create: { role: AdminRole.SUPER_ADMIN } },
      },
    });
    categoryName = `Seller E2E ${categorySlug.slice(-8)}`;
    const category = await prisma.category.create({
      data: {
        name: categoryName,
        slug: categorySlug,
        active: true,
      },
    });
    categoryId = category.id;
    const inactiveCategory = await prisma.category.create({
      data: {
        name: `${categoryName} inactive`,
        slug: `${categorySlug}-inactive`,
        active: false,
      },
    });
    inactiveCategoryId = inactiveCategory.id;

    const jwt = app.get(JwtService);
    sellerToken = await jwt.signAsync({
      sub: sellerId,
      role: 'seller',
      type: 'access',
    });
    otherSellerToken = await jwt.signAsync({
      sub: otherSellerId,
      role: 'seller',
      type: 'access',
    });
    adminToken = await jwt.signAsync({
      sub: adminId,
      role: 'admin',
      type: 'access',
    });
  });

  afterAll(async () => {
    if (prisma) {
      if (createdProductIds.length) {
        await prisma.product.deleteMany({
          where: { id: { in: createdProductIds } },
        });
      }
      const categoryIds = [categoryId, inactiveCategoryId].filter(Boolean);
      const allCategoryIds = [...categoryIds, ...createdCategoryIds];
      if (allCategoryIds.length) {
        await prisma.category.deleteMany({
          where: { id: { in: allCategoryIds } },
        });
      }
      if (adminId) {
        await prisma.auditLog.deleteMany({ where: { actorId: adminId } });
      }
      const ids = [sellerId, otherSellerId, adminId].filter(Boolean);
      if (ids.length) {
        await prisma.user.deleteMany({ where: { id: { in: ids } } });
      }
    }
    if (app) await app.close();
    if (mediaDirectory) {
      await rm(mediaDirectory, { recursive: true, force: true });
    }
    if (previousMediaDirectory === undefined) {
      delete process.env.PRODUCT_IMAGE_STORAGE_DIR;
    } else {
      process.env.PRODUCT_IMAGE_STORAGE_DIR = previousMediaDirectory;
    }
  });

  it('requires authentication for seller product listing', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/seller/products')
      .expect(401);
  });

  it('restricts category administration to authorized Admin accounts', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/admin/categories')
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${sellerToken}`)
      .expect(403);
  });

  it('creates and retrieves the approved main categories in display order', async () => {
    for (const [displayOrder, category] of INITIAL_MAIN_CATEGORIES.entries()) {
      const response = await request(app.getHttpServer())
        .post('/api/v1/admin/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...category, displayOrder })
        .expect(201);
      const createdCategory = bodyAs<CategoryResponse>(response.body);
      createdCategoryIds.push(createdCategory.id);
      initialCategoryIds.set(category.slug, createdCategory.id);
    }

    const response = await request(app.getHttpServer())
      .get('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const actualInitialCategories = bodyAs<CategoryResponse[]>(response.body)
      .filter((category) => initialCategoryIds.has(category.slug))
      .sort((left, right) => left.displayOrder - right.displayOrder);
    expect(actualInitialCategories.map(({ name }) => name)).toEqual(
      INITIAL_MAIN_CATEGORIES.map(({ name }) => name),
    );

    const electronicsId = initialCategoryIds.get('electronics')!;
    const edited = await request(app.getHttpServer())
      .patch(`/api/v1/admin/categories/${electronicsId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        description: 'Synthetic category description.',
        imageUrl: 'https://example.test/electronics.png',
      })
      .expect(200);
    expect(bodyAs<CategoryResponse>(edited.body)).toMatchObject({
      name: 'Electronics',
      slug: 'electronics',
      description: 'Synthetic category description.',
      imageUrl: 'https://example.test/electronics.png',
      active: true,
    });

    await request(app.getHttpServer())
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Another electronics category', slug: 'electronics' })
      .expect(409);

    const publicResponse = await request(app.getHttpServer())
      .get('/api/v1/products/categories')
      .expect(200);
    const publicCategories = bodyAs<CategoryResponse[]>(publicResponse.body);
    for (const { name, slug } of INITIAL_MAIN_CATEGORIES) {
      expect(
        publicCategories.some(
          (category) =>
            category.name === name &&
            category.slug === slug &&
            category.parentId === null,
        ),
      ).toBe(true);
    }
  });

  it('creates subcategories, rejects duplicates, and reorders sibling categories', async () => {
    mobileCategoryId = initialCategoryIds.get('mobiles')!;
    const createdChild = await request(app.getHttpServer())
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Smartphones',
        slug: 'smartphones',
        parentId: mobileCategoryId,
      })
      .expect(201);
    const createdChildCategory = bodyAs<CategoryResponse>(createdChild.body);
    mobileSubcategoryId = createdChildCategory.id;
    createdCategoryIds.push(mobileSubcategoryId);
    expect(createdChildCategory).toMatchObject({
      name: 'Smartphones',
      parentId: mobileCategoryId,
    });

    await request(app.getHttpServer())
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: ' smartphones ', slug: 'another-smartphone-slug' })
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Nested invalid', parentId: mobileSubcategoryId })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/categories/${mobileCategoryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: false })
      .expect(409);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/categories/${mobileSubcategoryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: false })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/categories/${mobileCategoryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: false })
      .expect(200);
    const hiddenCategories = await request(app.getHttpServer())
      .get('/api/v1/products/categories')
      .expect(200);
    const hiddenCategoryRows = bodyAs<CategoryResponse[]>(
      hiddenCategories.body,
    );
    expect(hiddenCategoryRows).not.toContainEqual(
      expect.objectContaining({ id: mobileCategoryId }),
    );
    expect(hiddenCategoryRows).not.toContainEqual(
      expect.objectContaining({ id: mobileSubcategoryId }),
    );
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/categories/${mobileCategoryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: true })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/categories/${mobileSubcategoryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: true })
      .expect(200);

    const adminCategories = await request(app.getHttpServer())
      .get('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const mainIds = bodyAs<CategoryResponse[]>(adminCategories.body)
      .filter((category) => category.parentId === null)
      .map((category) => category.id)
      .reverse();
    const reordered = await request(app.getHttpServer())
      .patch('/api/v1/admin/categories/reorder')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ parentId: null, categoryIds: mainIds })
      .expect(200);
    expect(
      bodyAs<CategoryResponse[]>(reordered.body).map((category) => category.id),
    ).toEqual(mainIds);
  });

  it('returns only active categories publicly with the seller form response shape', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/products/categories')
      .expect(200);

    const categories = bodyAs<CategoryResponse[]>(response.body);
    expect(Array.isArray(categories)).toBe(true);
    expect(categories).toContainEqual(
      expect.objectContaining({
        id: categoryId,
        name: categoryName,
        slug: categorySlug,
        parentId: null,
      }),
    );
    expect(categories).not.toContainEqual(
      expect.objectContaining({ id: inactiveCategoryId }),
    );
  });

  it('uploads an owned image and persists a pending product in PostgreSQL', async () => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0y8AAAAASUVORK5CYII=',
      'base64',
    );
    const upload = await request(app.getHttpServer())
      .post('/api/v1/media/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .attach('files', png, {
        filename: 'synthetic.png',
        contentType: 'image/png',
      })
      .expect(201);
    const uploadedImages = bodyAs<Array<{ url: string }>>(upload.body);
    expect(uploadedImages).toHaveLength(1);
    imageUrl = uploadedImages[0].url;

    productCode = `SKU-${randomUUID()}`;
    const created = await request(app.getHttpServer())
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        name: 'Synthetic persistence product',
        description: 'Synthetic product used only by the disposable E2E suite.',
        categoryId,
        price: 99.5,
        quantity: 5,
        productCode,
        brand: 'Synthetic brand',
        mrp: 120,
        lowStockAlert: 2,
        fashionAttributes: {},
        images: [{ url: imageUrl, altText: 'Synthetic test image' }],
        submitForReview: true,
      })
      .expect(201);

    const createdProduct = bodyAs<SellerProductResponse>(created.body);
    productId = createdProduct.id;
    createdProductIds.push(productId);
    expect(createdProduct).toMatchObject({
      sellerId,
      name: 'Synthetic persistence product',
      price: 99.5,
      status: 'pending',
      productCode,
      brand: 'Synthetic brand',
      mrp: 120,
      inventory: { quantity: 5, reserved: 0, availableQuantity: 5 },
      images: [{ url: imageUrl }],
    });

    const persisted = await request(app.getHttpServer())
      .get('/api/v1/seller/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .expect(200);
    expect(bodyAs<SellerProductResponse[]>(persisted.body)).toEqual([
      expect.objectContaining({
        id: productId,
        status: 'pending',
        productCode,
      }),
    ]);

    await request(app.getHttpServer())
      .get(`/api/v1${imageUrl}`)
      .expect(200)
      .expect('Content-Type', /image\/png/);
  });

  it('rejects spoofed ownership, invalid product data, and cross-seller edits', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        name: 'Spoofed seller product',
        description: 'The request must not choose an owner.',
        sellerId: otherSellerId,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        name: 'Invalid price product',
        description: 'Invalid input should be rejected.',
        categoryId,
        price: -1,
      })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}`)
      .set('Authorization', `Bearer ${otherSellerToken}`)
      .send({ name: 'Cross-seller edit' })
      .expect(404);
  });

  it('rejects product creation with an inactive category', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        name: 'Inactive category product',
        description: 'This category is intentionally inactive.',
        categoryId: inactiveCategoryId,
        price: 25,
        quantity: 1,
      })
      .expect(400);

    await expect(
      prisma.product.findMany({
        where: { name: 'Inactive category product' },
        select: { id: true },
      }),
    ).resolves.toEqual([]);
  });

  it('enforces unique product codes and does not create duplicates', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        name: 'Duplicate code product',
        description: 'A duplicate SKU must not be persisted.',
        categoryId,
        price: 20,
        productCode,
      })
      .expect(409);

    const products = await request(app.getHttpServer())
      .get('/api/v1/seller/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .expect(200);
    expect(bodyAs<SellerProductResponse[]>(products.body)).toHaveLength(1);
  });

  it('validates seller subcategory ownership and persists the selected child category', async () => {
    const electronicsCategoryId = initialCategoryIds.get('electronics')!;
    await request(app.getHttpServer())
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        name: 'Unrelated subcategory product',
        description:
          'The selected subcategory must belong to its stated parent.',
        categoryId: mobileSubcategoryId,
        parentCategoryId: electronicsCategoryId,
        price: 10,
        quantity: 1,
      })
      .expect(400);

    const response = await request(app.getHttpServer())
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        name: 'Valid subcategory product',
        description: 'A synthetic product under an active subcategory.',
        categoryId: mobileSubcategoryId,
        parentCategoryId: mobileCategoryId,
        price: 10,
        quantity: 1,
      })
      .expect(201);
    const createdSubcategoryProduct = bodyAs<SellerProductResponse>(
      response.body,
    );
    createdProductIds.push(createdSubcategoryProduct.id);
    expect(createdSubcategoryProduct).toMatchObject({
      categoryId: mobileCategoryId,
      category: 'Mobiles',
      subcategory: 'Smartphones',
    });
    await prisma.product.update({
      where: { id: createdSubcategoryProduct.id },
      data: { status: ProductStatus.APPROVED },
    });
    const catalogue = await request(app.getHttpServer())
      .get('/api/v1/products?category=mobiles')
      .expect(200);
    expect(bodyAs<CatalogueResponse>(catalogue.body).items).toContainEqual(
      expect.objectContaining({
        id: createdSubcategoryProduct.id,
        category: 'Mobiles',
        categoryId: 'mobiles',
        subcategory: 'Smartphones',
      }),
    );
  });

  it('preserves reserved stock and gates activation on moderation', async () => {
    await prisma.inventory.update({
      where: { productId },
      data: { reserved: 3 },
    });

    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ quantity: 2 })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'active' })
      .expect(400);

    await prisma.product.update({
      where: { id: productId },
      data: { status: ProductStatus.APPROVED },
    });
    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'inactive' })
      .expect(200)
      .expect((response) => {
        expect(bodyAs<SellerProductResponse>(response.body).status).toBe(
          'paused',
        );
      });

    const afterPause = await prisma.inventory.findUniqueOrThrow({
      where: { productId },
    });
    expect(afterPause).toMatchObject({ quantity: 5, reserved: 3 });

    await prisma.sellerProfile.update({
      where: { userId: sellerId },
      data: { verificationStatus: VerificationStatus.PENDING },
    });
    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'active' })
      .expect(403);
    await prisma.sellerProfile.update({
      where: { userId: sellerId },
      data: { verificationStatus: VerificationStatus.APPROVED },
    });

    const business = await prisma.business.findFirstOrThrow({
      where: { seller: { userId: sellerId } },
      select: { id: true },
    });
    await prisma.business.update({
      where: { id: business.id },
      data: { status: BusinessStatus.SUSPENDED },
    });
    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'active' })
      .expect(403);
    await prisma.business.update({
      where: { id: business.id },
      data: { status: BusinessStatus.ACTIVE },
    });

    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'active' })
      .expect(200)
      .expect((response) => {
        expect(bodyAs<SellerProductResponse>(response.body).status).toBe(
          'approved',
        );
      });
  });

  it('publishes approved products to the storefront and re-moderates edited content', async () => {
    const catalogue = await request(app.getHttpServer())
      .get(`/api/v1/products?category=${categorySlug}`)
      .expect(200);
    expect(bodyAs<CatalogueResponse>(catalogue.body).items).toEqual([
      expect.objectContaining({
        id: productId,
        name: 'Synthetic persistence product',
        originalPrice: 120,
        brand: 'Synthetic brand',
        image: imageUrl,
      }),
    ]);

    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ name: 'Updated synthetic product' })
      .expect(200)
      .expect((response) => {
        expect(bodyAs<SellerProductResponse>(response.body)).toMatchObject({
          name: 'Updated synthetic product',
          description:
            'Synthetic product used only by the disposable E2E suite.',
          status: 'pending',
          inventory: { quantity: 5, reserved: 3 },
        });
      });

    const hiddenCatalogue = await request(app.getHttpServer())
      .get(`/api/v1/products?category=${categorySlug}`)
      .expect(200);
    expect(bodyAs<CatalogueResponse>(hiddenCatalogue.body).items).toHaveLength(
      0,
    );
  });

  it('removes persisted image references when an image is deleted from the product', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ images: [] })
      .expect(200)
      .expect((response) => {
        expect(bodyAs<SellerProductResponse>(response.body).images).toEqual([]);
      });
  });

  it('archives without physically deleting the product row', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/seller/products/${productId}/archive`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .expect(200)
      .expect((response) => {
        expect(bodyAs<SellerProductResponse>(response.body).status).toBe(
          'archived',
        );
      });

    await expect(
      prisma.product.findUniqueOrThrow({ where: { id: productId } }),
    ).resolves.toMatchObject({ status: ProductStatus.ARCHIVED });
  });
});
