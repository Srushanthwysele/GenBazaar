import { Test, TestingModule } from '@nestjs/testing';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

describe('ProductsController', () => {
  let controller: ProductsController;
  const productsService = {
    findAll: jest.fn(),
    getCategories: jest.fn(),
    getFeatured: jest.fn(),
    findOne: jest.fn(),
    getRecommendations: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: productsService }],
    }).compile();

    controller = module.get<ProductsController>(ProductsController);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('returns a published product from the service', async () => {
    const product = { id: 'product-id' };
    productsService.findOne.mockResolvedValue(product);

    await expect(controller.findOne('product-id')).resolves.toBe(product);
    expect(productsService.findOne).toHaveBeenCalledWith('product-id', undefined);
  });

  it('returns catalogue listings from the service', async () => {
    const response = { items: [], page: 1, limit: 24, total: 0, totalPages: 0 };
    productsService.findAll.mockResolvedValue(response);
    await expect(controller.findAll({ page: 1, limit: 24 } as never)).resolves.toBe(response);
  });

  it('returns database categories and featured products', async () => {
    productsService.getCategories.mockResolvedValue([]);
    productsService.getFeatured.mockResolvedValue([]);
    await expect(controller.getCategories()).resolves.toEqual([]);
    await expect(controller.getFeatured()).resolves.toEqual([]);
  });

  it('returns product recommendations from the service', async () => {
    const recommendations = [{ id: 'recommended-product' }];
    productsService.getRecommendations.mockResolvedValue(recommendations);

    await expect(controller.getRecommendations('product-id')).resolves.toBe(
      recommendations,
    );
    expect(productsService.getRecommendations).toHaveBeenCalledWith(
      'product-id',
      undefined,
    );
  });
});
