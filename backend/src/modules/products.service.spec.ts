import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service';
import { ProductsService } from './products.service';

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

  beforeEach(async () => {
    prisma = {
      product: { findFirst: jest.fn(), findMany: jest.fn() },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: prisma },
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
          OR: expect.any(Array),
          category: expect.any(Object),
        }),
      }),
    );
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
