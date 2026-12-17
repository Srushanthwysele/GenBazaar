import { Test, TestingModule } from '@nestjs/testing';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

describe('ProductsController', () => {
  let controller: ProductsController;
  const productsService = {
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
    expect(productsService.findOne).toHaveBeenCalledWith('product-id');
  });

  it('returns product recommendations from the service', async () => {
    const recommendations = [{ id: 'recommended-product' }];
    productsService.getRecommendations.mockResolvedValue(recommendations);

    await expect(controller.getRecommendations('product-id')).resolves.toBe(
      recommendations,
    );
    expect(productsService.getRecommendations).toHaveBeenCalledWith(
      'product-id',
    );
  });
});
