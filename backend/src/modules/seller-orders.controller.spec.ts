import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { AuthUser } from './auth/auth-user.interface';
import { OrdersService } from './orders.service';
import { SellerOrdersController } from './seller-orders.controller';

describe('SellerOrdersController', () => {
  let controller: SellerOrdersController;
  const orders = {
    listSellerOrders: jest.fn(),
    getSellerOrder: jest.fn(),
    rejectSellerOrder: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SellerOrdersController],
      providers: [{ provide: OrdersService, useValue: orders }],
    }).compile();
    controller = module.get<SellerOrdersController>(SellerOrdersController);
  });

  it('requires a seller role before reading seller orders', () => {
    expect(() =>
      controller.list(
        { id: 'user-id', role: 'customer' } as AuthUser,
        { page: 1, limit: 20 },
      ),
    ).toThrow(ForbiddenException);
    expect(orders.listSellerOrders).not.toHaveBeenCalled();
  });

  it('rejects invalid roles without invoking rejection', () => {
    expect(() =>
      controller.reject(
        { id: 'user-id', role: 'admin' } as AuthUser,
        'seller-order-id',
        { reason: 'Synthetic rejection reason' },
      ),
    ).toThrow(ForbiddenException);
    expect(orders.rejectSellerOrder).not.toHaveBeenCalled();
  });
});
