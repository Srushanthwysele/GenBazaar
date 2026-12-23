import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SellerInventoryController } from './seller-inventory.controller';
import { SellersService } from './sellers.service';

describe('SellerInventoryController', () => {
  let controller: SellerInventoryController;
  const sellers = {
    listInventory: jest.fn(),
    getInventory: jest.fn(),
    updateInventory: jest.fn(),
  };
  const seller = {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Seller',
    email: 'seller@example.com',
    role: 'seller' as const,
    status: 'active',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SellerInventoryController],
      providers: [{ provide: SellersService, useValue: sellers }],
    }).compile();
    controller = module.get(SellerInventoryController);
  });

  it('uses JWT seller identity to list inventory', async () => {
    await controller.list(seller);
    expect(sellers.listInventory).toHaveBeenCalledWith(seller.id);
  });

  it('uses JWT seller identity to retrieve and update inventory', async () => {
    const productId = '00000000-0000-4000-8000-000000000010';
    await controller.get(seller, productId);
    await controller.update(seller, productId, {
      quantity: 10,
      operation: 'set',
    });
    expect(sellers.getInventory).toHaveBeenCalledWith(seller.id, productId);
    expect(sellers.updateInventory).toHaveBeenCalledWith(seller.id, productId, {
      quantity: 10,
      operation: 'set',
    });
  });

  it('rejects customer access', () => {
    expect(() =>
      controller.list({
        ...seller,
        role: 'customer',
      }),
    ).toThrow(ForbiddenException);
    expect(sellers.listInventory).not.toHaveBeenCalled();
  });
});
