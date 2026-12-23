import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { CheckoutService } from './checkout.service';
import { DeliveryService } from './delivery.service';

describe('CheckoutService', () => {
  let service: CheckoutService;
  let configValues: Record<string, string>;
  let transaction: {
    customerProfile: { findUnique: jest.Mock };
    address: { findFirst: jest.Mock };
    product: { findMany: jest.Mock };
  };

  beforeEach(async () => {
    configValues = {
      DELIVERY_SERVICEABLE_PINCODES: '560001',
      DELIVERY_FEE_INR: '35',
      DELIVERY_ESTIMATE_DAYS: '3',
      CASH_ON_DELIVERY_ENABLED: 'true',
    };
    transaction = {
      customerProfile: { findUnique: jest.fn().mockResolvedValue({ id: 'customer-1' }) },
      address: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'address-1',
          userId: 'user-1',
          postalCode: '560001',
          line1: '12 Main Road',
          line2: 'Indiranagar',
          landmark: null,
          city: 'Bengaluru',
          state: 'Karnataka',
        }),
      },
      product: { findMany: jest.fn().mockResolvedValue([{
        id: 'product-1',
        name: 'Local product',
        price: '12.50',
        business: { name: 'Local seller', slug: 'local-seller', sellerId: 'seller-1' },
        images: [],
        inventory: { id: 'inventory-1', quantity: 5, reserved: 1 },
        variants: [],
      }]) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CheckoutService,
        DeliveryService,
        {
          provide: ConfigService,
          useValue: { get: jest.fn((key: string) => configValues[key]) },
        },
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn((callback: (tx: typeof transaction) => unknown) => callback(transaction)),
          },
        },
      ],
    }).compile();

    service = module.get<CheckoutService>(CheckoutService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('marks unconfigured payment providers unavailable and gates COD on serviceability', () => {
    configValues.CASH_ON_DELIVERY_ENABLED = 'false';
    const result = service.options('560001');

    expect(result.paymentMethods.filter((method) => method.available)).toHaveLength(0);
    expect(result.delivery.serviceable).toBe(true);
    expect(result.delivery.fee).toBe(35);
  });

  it('builds a quote from current server prices and configured delivery charges', async () => {
    const result = await service.quote('user-1', {
      addressId: 'address-1',
      items: [{ productId: 'product-1', quantity: 2 }],
    });

    expect(result.summary).toMatchObject({
      price: 25,
      subtotal: 25,
      deliveryFee: 35,
      total: 60,
      couponDiscount: 0,
      platformFee: 0,
      handlingFee: 0,
      convenienceFee: 0,
    });
    expect(result.lines[0].unitPrice).toBe(12.5);
  });

  it('rejects a coupon that has no server-side checkout configuration', async () => {
    await expect(service.quote('user-1', {
      addressId: 'address-1',
      items: [{ productId: 'product-1', quantity: 1 }],
      couponCode: 'LOCAL10',
    })).rejects.toThrow('Coupons are not currently configured');
  });

  it('rejects quantities exceeding current available inventory', async () => {
    await expect(service.quote('user-1', {
      addressId: 'address-1',
      items: [{ productId: 'product-1', quantity: 5 }],
    })).rejects.toThrow('Only 4 of Local product are available.');
  });

  it('does not claim delivery serviceability without configured PIN codes', () => {
    configValues.DELIVERY_SERVICEABLE_PINCODES = '';
    expect(service.options('560001').delivery).toMatchObject({
      configured: false,
      serviceable: false,
      fee: null,
    });
  });
});
