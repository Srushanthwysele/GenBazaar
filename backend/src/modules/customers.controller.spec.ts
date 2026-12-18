import { Test, TestingModule } from '@nestjs/testing';
import { CustomersController } from './customers.controller';
import { ForbiddenException } from '@nestjs/common';
import { CustomersService } from './customers.service';

describe('CustomersController', () => {
  let controller: CustomersController;
  const customersService = {
    deactivateAccount: jest.fn(),
    deleteAccount: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomersController],
      providers: [
        {
          provide: CustomersService,
          useValue: customersService,
        },
      ],
    }).compile();

    controller = module.get<CustomersController>(CustomersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('rejects password changes for non-customer users', () => {
    expect(() =>
      controller.changePassword(
        {
          id: '00000000-0000-4000-8000-000000000001',
          name: 'Seller',
          email: 'seller@example.com',
          role: 'seller',
          status: 'active',
          emailVerified: true,
        },
        {
          currentPassword: 'OldPassword123!',
          newPassword: 'NewPassword456!',
          confirmPassword: 'NewPassword456!',
        },
      ),
    ).toThrow(ForbiddenException);
  });

  it('uses the authenticated customer identity for deactivation', () => {
    const user = {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Customer',
      email: 'customer@example.com',
      role: 'customer' as const,
      status: 'active',
    };
    const input = { currentPassword: 'CurrentPassword123!' };

    controller.deactivateAccount(user, input);

    expect(customersService.deactivateAccount).toHaveBeenCalledWith(
      user.id,
      input,
    );
  });

  it('rejects deactivation requests from non-customer users', () => {
    expect(() =>
      controller.deactivateAccount(
        {
          id: '00000000-0000-4000-8000-000000000002',
          name: 'Seller',
          email: 'seller@example.com',
          role: 'seller',
          status: 'active',
        },
        { currentPassword: 'CurrentPassword123!' },
      ),
    ).toThrow(ForbiddenException);
    expect(customersService.deactivateAccount).not.toHaveBeenCalled();
  });

  it('uses the authenticated customer identity for permanent deletion', () => {
    const user = {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Customer',
      email: 'customer@example.com',
      role: 'customer' as const,
      status: 'active',
    };
    const input = {
      currentPassword: 'CurrentPassword123!',
      confirmation: 'DELETE',
    };

    controller.deleteAccount(user, input);

    expect(customersService.deleteAccount).toHaveBeenCalledWith(
      user.id,
      input,
    );
  });

  it('rejects permanent deletion requests from non-customer users', () => {
    expect(() =>
      controller.deleteAccount(
        {
          id: '00000000-0000-4000-8000-000000000002',
          name: 'Seller',
          email: 'seller@example.com',
          role: 'seller',
          status: 'active',
        },
        {
          currentPassword: 'CurrentPassword123!',
          confirmation: 'DELETE',
        },
      ),
    ).toThrow(ForbiddenException);
    expect(customersService.deleteAccount).not.toHaveBeenCalled();
  });
});
