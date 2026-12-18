import { Test, TestingModule } from '@nestjs/testing';
import { CustomersController } from './customers.controller';
import { ForbiddenException } from '@nestjs/common';
import { CustomersService } from './customers.service';

describe('CustomersController', () => {
  let controller: CustomersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomersController],
      providers: [
        {
          provide: CustomersService,
          useValue: {},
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
});
