import { ForbiddenException } from '@nestjs/common';
import { BusinessesController } from './businesses.controller';
import { BusinessesService } from './businesses.service';

describe('BusinessesController', () => {
  const businesses = {
    getProfile: jest.fn(),
    createProfile: jest.fn(),
    updateProfile: jest.fn(),
    requestActivation: jest.fn(),
  };
  const controller = new BusinessesController(
    businesses as unknown as BusinessesService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('uses the authenticated seller identity for profile retrieval', async () => {
    businesses.getProfile.mockResolvedValue({ id: 'business-id' });

    await expect(
      controller.getProfile({
        id: 'seller-user-id',
        name: 'Seller',
        email: 'seller@example.test',
        role: 'seller',
      }),
    ).resolves.toEqual({ id: 'business-id' });
    expect(businesses.getProfile).toHaveBeenCalledWith('seller-user-id');
  });

  it('uses the authenticated seller identity for profile updates', async () => {
    businesses.updateProfile.mockResolvedValue({ id: 'business-id' });
    const input = { description: 'Updated description' };

    await expect(
      controller.updateProfile(
        {
          id: 'seller-user-id',
          name: 'Seller',
          email: 'seller@example.test',
          role: 'seller',
        },
        input,
      ),
    ).resolves.toEqual({ id: 'business-id' });
    expect(businesses.updateProfile).toHaveBeenCalledWith(
      'seller-user-id',
      input,
    );
  });

  it('rejects non-seller users before calling the profile service', () => {
    expect(() =>
      controller.getProfile({
        id: 'admin-user-id',
        name: 'Admin',
        email: 'admin@example.test',
        role: 'admin',
      }),
    ).toThrow(ForbiddenException);
    expect(businesses.getProfile).not.toHaveBeenCalled();
  });

  it('submits activation for the authenticated seller only', async () => {
    businesses.requestActivation.mockResolvedValue({
      id: 'business-id',
      activationStatus: 'pending',
    });

    await expect(
      controller.requestActivation({
        id: 'seller-user-id',
        name: 'Seller',
        email: 'seller@example.test',
        role: 'seller',
      }),
    ).resolves.toMatchObject({ activationStatus: 'pending' });
    expect(businesses.requestActivation).toHaveBeenCalledWith(
      'seller-user-id',
    );
    expect(() => controller.requestActivation({
      id: 'admin-user-id',
      name: 'Admin',
      email: 'admin@example.test',
      role: 'admin',
    })).toThrow(ForbiddenException);
  });
});
