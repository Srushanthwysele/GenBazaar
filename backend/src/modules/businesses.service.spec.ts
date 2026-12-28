import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  BusinessActivationStatus,
  BusinessStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { BusinessesService } from './businesses.service';

const SELLER_ID = '00000000-0000-4000-8000-000000000001';
const BUSINESS_ID = '00000000-0000-4000-8000-000000000002';
const CATEGORY_ID = '00000000-0000-4000-8000-000000000003';

const profile = {
  id: BUSINESS_ID,
  sellerId: '00000000-0000-4000-8000-000000000004',
  name: 'Synthetic shop',
  slug: 'synthetic-shop',
  description: 'Synthetic description',
  businessType: 'individual',
  ownerName: 'Synthetic seller',
  subcategory: null,
  yearEstablished: null,
  addressLine: '1 Test Street',
  area: null,
  district: null,
  city: 'Test City',
  state: 'Test State',
  postalCode: '500001',
  pickupAddress: null,
  landmark: null,
  ownerPhone: '+919876543210',
  businessPhone: null,
  businessEmail: 'seller@example.test',
  whatsapp: null,
  openingHours: null,
  logoUrl: null,
  coverUrl: null,
  exteriorUrl: null,
  interiorUrl: null,
  status: BusinessStatus.DRAFT,
  activationStatus: BusinessActivationStatus.DRAFT,
  activationRequestedAt: null,
  activationReviewedAt: null,
  activationReviewedBy: null,
  activationReviewReason: null,
  activationReviewer: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  seller: {
    sellerType: 'individual',
    gstStatus: null,
    gstNumber: null,
    verificationStatus: VerificationStatus.PENDING,
    user: {
      name: 'Synthetic seller',
      email: 'seller@example.test',
      phone: '+919876543210',
      status: 'ACTIVE',
    },
  },
  categories: [
    {
      id: CATEGORY_ID,
      name: 'Synthetic category',
      slug: 'synthetic-category',
      parentId: null,
      active: true,
      displayOrder: 0,
      parent: null,
    },
  ],
};

describe('BusinessesService', () => {
  const prisma = {
    business: {
      findFirst: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    sellerProfile: { findUnique: jest.fn() },
    category: { findMany: jest.fn() },
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
  };
  let service: BusinessesService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.business.findUniqueOrThrow.mockResolvedValue({
      ...profile,
      seller: {
        ...profile.seller,
        verificationStatus: VerificationStatus.APPROVED,
      },
    });
    prisma.business.updateMany.mockResolvedValue({ count: 1 });
    prisma.$transaction.mockImplementation(
      (callback: (transaction: typeof prisma) => unknown) => callback(prisma),
    );
    service = new BusinessesService(prisma as unknown as PrismaService);
  });

  it('returns the authenticated seller business and server-calculated completion', async () => {
    prisma.business.findFirst.mockResolvedValue(profile);

    await expect(service.getProfile(SELLER_ID)).resolves.toMatchObject({
      id: BUSINESS_ID,
      shopName: 'Synthetic shop',
      categoryIds: [CATEGORY_ID],
      completion: {
        percent: 100,
        completed: 7,
        total: 7,
        isComplete: true,
      },
    });
    expect(prisma.business.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { seller: { userId: SELLER_ID } },
        orderBy: { createdAt: 'asc' },
      }),
    );
  });

  it('keeps omitted fields and business status unchanged during a partial update', async () => {
    prisma.business.findFirst.mockResolvedValue(profile);
    prisma.business.update.mockResolvedValue({
      ...profile,
      description: 'Updated description',
    });

    await expect(
      service.updateProfile(SELLER_ID, { description: 'Updated description' }),
    ).resolves.toMatchObject({
      description: 'Updated description',
      businessStatus: 'draft',
      activationStatus: 'draft',
      addressLine: '1 Test Street',
    });
    expect(prisma.business.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: BUSINESS_ID },
        data: { description: 'Updated description' },
      }),
    );
    expect(prisma.category.findMany).not.toHaveBeenCalled();
  });

  it('rejects inactive category assignments without updating the business', async () => {
    prisma.business.findFirst.mockResolvedValue(profile);
    prisma.category.findMany.mockResolvedValue([
      { id: CATEGORY_ID, active: false, parentId: null, parent: null },
    ]);

    await expect(
      service.updateProfile(SELLER_ID, { categoryIds: [CATEGORY_ID] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.business.update).not.toHaveBeenCalled();
  });

  it('does not create another business profile when one already exists', async () => {
    prisma.sellerProfile.findUnique.mockResolvedValue({
      id: profile.sellerId,
    });
    prisma.business.findFirst.mockResolvedValue({ id: BUSINESS_ID });

    await expect(
      service.createProfile(SELLER_ID, { shopName: 'Duplicate shop' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.business.create).not.toHaveBeenCalled();
  });

  it('rejects references to another seller’s uploaded photos', async () => {
    prisma.business.findFirst.mockResolvedValue(profile);

    await expect(
      service.updateProfile(SELLER_ID, {
        photos: {
          logo: '/media/products/00000000-0000-4000-8000-000000000099/00000000-0000-4000-8000-000000000010.jpg',
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.business.update).not.toHaveBeenCalled();
  });

  it('returns no profile rather than selecting another seller’s business', async () => {
    prisma.business.findFirst.mockResolvedValue(null);

    await expect(service.getProfile(SELLER_ID)).resolves.toBeNull();
    expect(prisma.business.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { seller: { userId: SELLER_ID } },
      }),
    );
  });

  it('does not allow updates when the authenticated seller has no business', async () => {
    prisma.business.findFirst.mockResolvedValue(null);

    await expect(
      service.updateProfile(SELLER_ID, { description: 'Changed' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.business.update).not.toHaveBeenCalled();
  });

  it('submits a complete, verified business for Admin review', async () => {
    prisma.business.findFirst
      .mockResolvedValueOnce({ id: BUSINESS_ID })
      .mockResolvedValueOnce({
        ...profile,
        activationStatus: BusinessActivationStatus.PENDING,
        activationRequestedAt: new Date('2026-01-02T00:00:00Z'),
      });
    prisma.business.findUniqueOrThrow.mockResolvedValue({
      ...profile,
      seller: {
        ...profile.seller,
        verificationStatus: VerificationStatus.APPROVED,
      },
    });

    await expect(service.requestActivation(SELLER_ID)).resolves.toMatchObject({
      id: BUSINESS_ID,
      activationStatus: 'pending',
      activationRequestedAt: '2026-01-02T00:00:00.000Z',
    });
    expect(prisma.business.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          activationStatus: { not: BusinessActivationStatus.PENDING },
        }),
        data: expect.objectContaining({
          activationStatus: BusinessActivationStatus.PENDING,
          activationReviewReason: null,
        }),
      }),
    );
  });

  it('requires a complete profile and approved seller verification before submission', async () => {
    prisma.business.findFirst.mockResolvedValue({ id: BUSINESS_ID });
    prisma.business.findUniqueOrThrow
      .mockResolvedValueOnce({
        ...profile,
        addressLine: null,
        seller: {
          ...profile.seller,
          verificationStatus: VerificationStatus.APPROVED,
        },
      })
      .mockResolvedValueOnce({
        ...profile,
        seller: {
          ...profile.seller,
          verificationStatus: VerificationStatus.PENDING,
        },
      });

    await expect(service.requestActivation(SELLER_ID)).rejects.toThrow(
      'Complete the business profile',
    );
    expect(prisma.business.updateMany).not.toHaveBeenCalled();

    await expect(service.requestActivation(SELLER_ID)).rejects.toThrow(
      'Seller verification status is pending',
    );
    expect(prisma.business.updateMany).not.toHaveBeenCalled();
  });

  it('prevents profile changes while the activation request is pending', async () => {
    prisma.business.findFirst.mockResolvedValue({ id: BUSINESS_ID });
    prisma.business.findUniqueOrThrow.mockResolvedValue({
      ...profile,
      activationStatus: BusinessActivationStatus.PENDING,
    });

    await expect(
      service.updateProfile(SELLER_ID, { description: 'Updated while pending' }),
    ).rejects.toThrow('locked while activation is pending');
    expect(prisma.business.update).not.toHaveBeenCalled();
  });
});
