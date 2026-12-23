import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SellerProductsController } from './seller-products.controller';
import { SellerProductsService } from './seller-products.service';

describe('SellerProductsController', () => {
  let controller: SellerProductsController;
  const products = {
    list: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    setStatus: jest.fn(),
    archive: jest.fn(),
  };
  const seller = {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Synthetic seller',
    email: 'seller@example.test',
    role: 'seller' as const,
  };
  const productId = '00000000-0000-4000-8000-000000000010';

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SellerProductsController],
      providers: [{ provide: SellerProductsService, useValue: products }],
    }).compile();
    controller = module.get(SellerProductsController);
  });

  it('uses the authenticated seller identity for product listing and creation', () => {
    const input = {
      name: 'Synthetic listing',
      description: 'Synthetic description',
      categoryId: productId,
      price: 100,
      sellerId: 'untrusted-owner',
    };
    controller.list(seller);
    controller.create(seller, input);

    expect(products.list).toHaveBeenCalledWith(seller.id);
    expect(products.create).toHaveBeenCalledWith(seller.id, input);
  });

  it('uses the authenticated seller identity for updates and status changes', () => {
    const input = { name: 'Updated synthetic listing' };
    controller.update(seller, productId, input);
    controller.setStatus(seller, productId, { status: 'inactive' });
    controller.archive(seller, productId);

    expect(products.update).toHaveBeenCalledWith(seller.id, productId, input);
    expect(products.setStatus).toHaveBeenCalledWith(seller.id, productId, 'inactive');
    expect(products.archive).toHaveBeenCalledWith(seller.id, productId);
  });

  it('rejects non-seller identities before accessing product services', () => {
    expect(() => controller.list({ ...seller, role: 'customer' })).toThrow(
      ForbiddenException,
    );
    expect(products.list).not.toHaveBeenCalled();
  });
});
