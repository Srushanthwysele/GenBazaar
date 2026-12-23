import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { VerificationService } from './verification.service';
import {
  AdminVerificationController,
  SellerVerificationController,
} from './verification.controller';

describe('Verification controllers', () => {
  let sellerController: SellerVerificationController;
  let adminController: AdminVerificationController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SellerVerificationController, AdminVerificationController],
      providers: [
        {
          provide: VerificationService,
          useValue: {
            getSellerStatus: jest.fn(),
            listAdminSubmissions: jest.fn(),
          },
        },
      ],
    }).compile();

    sellerController = module.get(SellerVerificationController);
    adminController = module.get(AdminVerificationController);
  });

  it('rejects customers from seller verification endpoints', () => {
    expect(() =>
      sellerController.status({
        id: 'customer-1',
        name: 'Customer',
        email: 'customer@example.test',
        role: 'customer',
      }),
    ).toThrow(ForbiddenException);
  });

  it('rejects non-verification Admin roles from the review queue', () => {
    expect(() =>
      adminController.submissions({
        id: 'operations-1',
        name: 'Operations Admin',
        email: 'ops@example.test',
        role: 'admin',
        adminRole: 'operations_admin',
        status: 'active',
      }),
    ).toThrow(ForbiddenException);
  });
});
