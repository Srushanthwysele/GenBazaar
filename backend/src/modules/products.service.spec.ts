import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { ProductsService } from './products.service';
import { EliteAccessService } from './elite-access.service';

function makeProduct(
  id: string,
  categoryId: string,
  parentId: string | null,
  inventory = { quantity: 5, reserved: 0 },
) {
  return {
    id,
    categoryId,
    name: id,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    description: null,
    price: 100,
    category: {
      id: categoryId,
      name: categoryId,
      slug: categoryId,
      parentId,
      parent: null,
    },
    business: { name: 'Local Store', slug: 'local-store', seller: {} },
    images: [{ url: `/images/${id}.jpg` }],
    inventory,
    variants: [],
    reviews: [{ rating: 5 }],
  };
}

describe('ProductsService', () => {
  let service: ProductsService;
  let prisma: { product: { findFirst: jest.Mock; findMany: jest.Mock } };
  let eliteAccess: {
    canAccess: jest.Mock;
    assertPublicProductAccess: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      product: { findFirst: jest.fn(), findMany: jest.fn() },
    };
    eliteAccess = {
      canAccess: jest.fn().mockResolvedValue(true),
      assertPublicProductAccess: jest.fn().mockImplementation(
        async (_userId: string | undefined, metadata: { collectionTier?: string }) => {
          if (metadata?.collectionTier === 'LUXURY' && !await eliteAccess.canAccess()) {
            throw new NotFoundException('Product not found.');
          }
        },
      ),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: EliteAccessService,
          useValue: eliteAccess,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('ranks available same-category products ahead of related subcategories', async () => {
    const current = makeProduct('current', 'fashion', null);
    const sameCategory = makeProduct('same-category', 'fashion', null);
    const siblingSubcategory = makeProduct('sibling', 'sarees', 'fashion');
    const unavailable = makeProduct('unavailable', 'fashion', null, {
      quantity: 4,
      reserved: 4,
    });
    prisma.product.findFirst.mockResolvedValue(current);
    prisma.product.findMany.mockResolvedValue([
      siblingSubcategory,
      unavailable,
      sameCategory,
      { ...sameCategory },
    ]);

    const recommendations = await service.getRecommendations('current');

    expect(recommendations.map((product) => product.id)).toEqual([
      'same-category',
      'sibling',
    ]);
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { not: 'current' },
          images: { some: {} },
          status: 'APPROVED',
        }),
      }),
    );
  });

  it('returns not found when the viewed product is unavailable', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(service.getRecommendations('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.product.findMany).not.toHaveBeenCalled();
  });

  it('lists published products with search and pagination', async () => {
    const products = [
      makeProduct('first', 'fashion', null),
      makeProduct('second', 'fashion', null),
    ];
    prisma.product.findMany.mockResolvedValue(products);

    const result = await service.findAll({
      page: 1,
      limit: 1,
      search: 'first',
      category: 'fashion',
      sort: 'recommended',
      availability: 'all',
    });

    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(2);
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.any(Array),
          category: expect.any(Object),
        }),
      }),
    );
    const searchFilters = prisma.product.findMany.mock.calls[0][0].where.AND;
    expect(searchFilters[0].OR).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sellerMetadata: expect.objectContaining({
          path: ['brand'],
          string_contains: 'first',
          mode: 'insensitive',
        }),
      }),
    ]));
    const filter = prisma.product.findMany.mock.calls[0][0].where.category.is.OR;
    expect(filter).toEqual(
      expect.arrayContaining([
        { parent: { is: { slug: 'fashion' } } },
        {
          parent: {
            is: { name: { equals: 'fashion', mode: 'insensitive' } },
          },
        },
      ]),
    );
  });

  it('searches combined terms across brand, product attributes, and collection tier', async () => {
    prisma.product.findMany.mockResolvedValue([]);

    await service.findAll({
      page: 1,
      limit: 10,
      search: 'premium formal',
      sort: 'recommended',
      availability: 'all',
    });

    const searchFilters = prisma.product.findMany.mock.calls[0][0].where.AND;
    expect(searchFilters).toHaveLength(2);
    expect(searchFilters[0].OR).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sellerMetadata: { path: ['collectionTier'], equals: 'PREMIUM' },
      }),
    ]));
    expect(searchFilters[1].OR).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sellerMetadata: expect.objectContaining({
          path: ['brand'],
          string_contains: 'formal',
        }),
      }),
    ]));
  });

  it('exposes only an explicitly assigned collection tier in the public catalogue', async () => {
    prisma.product.findMany.mockResolvedValue([
      {
        ...makeProduct('curated-product', 'fashion', null),
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
        sellerMetadata: { brand: 'Listed label', collectionTier: 'LUXURY' },
        images: [{ id: 'image-1', url: '/images/item.jpg', altText: null, sortOrder: 0 }],
      },
    ]);

    const result = await service.findAll({
      page: 1,
      limit: 10,
      sort: 'recommended',
      availability: 'all',
    });

    expect(result.items[0]).toMatchObject({
      brand: 'Listed label',
      collectionTier: 'LUXURY',
      createdAt: '2026-12-01T00:00:00.000Z',
    });
  });

  it('filters Luxury products from restricted catalogue results', async () => {
    eliteAccess.canAccess.mockResolvedValue(false);
    prisma.product.findMany.mockResolvedValue([
      {
        ...makeProduct('everyday-product', 'fashion', null),
        sellerMetadata: {},
      },
      {
        ...makeProduct('restricted-product', 'fashion', null),
        sellerMetadata: { collectionTier: 'LUXURY' },
      },
    ]);

    const result = await service.findAll({
      page: 1,
      limit: 10,
      sort: 'recommended',
      availability: 'all',
    });

    expect(result.items.map((product) => product.id)).toEqual(['everyday-product']);
    expect(result.total).toBe(1);
  });

  it('hides a restricted Luxury product from direct product lookup', async () => {
    eliteAccess.canAccess.mockResolvedValue(false);
    prisma.product.findFirst.mockResolvedValue({
      ...makeProduct('restricted-product', 'fashion', null),
      sellerMetadata: { collectionTier: 'LUXURY' },
    });

    await expect(service.findOne('restricted-product')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('returns available stock after subtracting reserved inventory', async () => {
    prisma.product.findFirst.mockResolvedValue(
      makeProduct('available-product', 'fashion', null, {
        quantity: 5,
        reserved: 2,
      }),
    );

    const product = await service.findOne('available-product');

    expect(product.stock).toBe(3);
    expect(product.inStock).toBe(true);
    expect(product.availability).toBe('in_stock');
  });
});
