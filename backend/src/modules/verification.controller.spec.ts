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
  const verification = {
    getSellerStatus: jest.fn(),
    listAdminSubmissions: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SellerVerificationController, AdminVerificationController],
      providers: [
        {
          provide: VerificationService,
          useValue: verification,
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

  it.each(['super_admin', 'verification_admin'])(
    'allows %s to list verification submissions',
    async (adminRole) => {
      await adminController.submissions({
        id: 'admin-1',
        name: 'Authorized Admin',
        email: 'admin@example.test',
        role: 'admin',
        adminRole,
        status: 'active',
      });

      expect(verification.listAdminSubmissions).toHaveBeenCalledTimes(1);
    },
  );

  it('rejects inactive verification Admin accounts', () => {
    expect(() =>
      adminController.submissions({
        id: 'admin-1',
        name: 'Inactive Admin',
        email: 'admin@example.test',
        role: 'admin',
        adminRole: 'verification_admin',
        status: 'inactive',
      }),
    ).toThrow(ForbiddenException);
  });
});
