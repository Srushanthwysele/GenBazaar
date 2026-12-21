import { Test, TestingModule } from '@nestjs/testing';
import { CheckoutService } from './checkout.service';
import { PrismaService } from '../database/prisma.service';
import { InventoryReservationService } from './inventory-reservation.service';
import { ConfigService } from '@nestjs/config';

describe('CheckoutService', () => {
  let service: CheckoutService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CheckoutService,
        { provide: PrismaService, useValue: {} },
        {
          provide: InventoryReservationService,
          useValue: { expireReservations: jest.fn() },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn(() => 900) },
        },
      ],
    }).compile();

    service = module.get<CheckoutService>(CheckoutService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
