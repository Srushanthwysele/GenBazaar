import { ForbiddenException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { CartController } from './cart.controller';
import { JwtAuthGuard } from './auth/jwt-auth.guard';

describe('CartController', () => {
  const user = {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Synthetic customer',
    email: 'customer@example.invalid',
    role: 'customer' as const,
  };
  const cart = {
    getCart: jest.fn(),
    addItem: jest.fn(),
    synchronizeGuestCart: jest.fn(),
    updateItem: jest.fn(),
    removeItem: jest.fn(),
    clearCart: jest.fn(),
  };
  const controller = new CartController(cart as never);

  beforeEach(() => jest.clearAllMocks());

  it('requires the JWT guard and derives the owner from the authenticated user', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, CartController)).toContain(
      JwtAuthGuard,
    );
    void controller.getCart(user);
    expect(cart.getCart).toHaveBeenCalledWith(user.id);
  });

  it('rejects non-customer roles', () => {
    expect(() => controller.getCart({ ...user, role: 'seller' })).toThrow(
      ForbiddenException,
    );
    expect(cart.getCart).not.toHaveBeenCalled();
  });
});
