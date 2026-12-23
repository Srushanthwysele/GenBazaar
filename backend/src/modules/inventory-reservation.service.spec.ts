import { BadRequestException, ConflictException } from '@nestjs/common';
import { InventoryReservationStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { InventoryReservationService } from './inventory-reservation.service';

describe('InventoryReservationService', () => {
  const tx = {
    $queryRaw: jest.fn(),
    inventoryReservation: {
      createMany: jest.fn(),
      findMany: jest.fn(),
      updateMany: jest.fn(),
    },
  };
  const prisma = {
    inventoryReservation: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  let service: InventoryReservationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new InventoryReservationService(
      prisma as unknown as PrismaService,
    );
  });

  it('atomically reserves every requested product', async () => {
    tx.$queryRaw.mockResolvedValue([{ id: 'inventory-id' }]);

    await service.reserveInTransaction(
      tx as never,
      'order-id',
      [
        { productId: 'product-a', quantity: 2 },
        { productId: 'product-b', quantity: 3 },
      ],
      new Date('2026-12-21T00:15:00Z'),
    );

    expect(tx.$queryRaw).toHaveBeenCalledTimes(2);
    expect(tx.inventoryReservation.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          productId: 'product-a',
          quantity: 2,
          status: InventoryReservationStatus.RESERVED,
        }),
        expect.objectContaining({
          productId: 'product-b',
          quantity: 3,
          status: InventoryReservationStatus.RESERVED,
        }),
      ],
    });
  });

  it('rejects insufficient stock before creating reservation records', async () => {
    tx.$queryRaw.mockResolvedValue([]);

    await expect(
      service.reserveInTransaction(
        tx as never,
        'order-id',
        [{ productId: 'product-a', quantity: 2 }],
        new Date('2026-12-21T00:15:00Z'),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.inventoryReservation.createMany).not.toHaveBeenCalled();
  });

  it('confirms active reservations and converts them to permanent deductions', async () => {
    tx.inventoryReservation.findMany.mockResolvedValue([
      {
        id: 'reservation-a',
        productId: 'product-a',
        quantity: 2,
        status: InventoryReservationStatus.RESERVED,
      },
    ]);
    tx.$queryRaw.mockResolvedValue([{ id: 'inventory-id' }]);

    await service.confirmInTransaction(tx as never, 'order-id');

    expect(tx.$queryRaw).toHaveBeenCalledTimes(2);
    const calls = tx.inventoryReservation.updateMany.mock.calls as unknown as [
      {
        where: { orderId: string; status: InventoryReservationStatus };
        data: { status: InventoryReservationStatus };
      },
    ][];
    expect(calls[0]?.[0]).toMatchObject({
      where: {
        orderId: 'order-id',
        status: InventoryReservationStatus.RESERVED,
      },
      data: {
        status: InventoryReservationStatus.CONFIRMED,
      },
    });
  });

  it('rejects release of already confirmed reservations', async () => {
    tx.inventoryReservation.findMany.mockResolvedValue([
      {
        id: 'reservation-a',
        productId: 'product-a',
        quantity: 2,
        status: InventoryReservationStatus.CONFIRMED,
      },
    ]);

    await expect(
      service.releaseInTransaction(tx as never, 'order-id', 'RELEASED'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('allows cancellation after an expired reservation', async () => {
    tx.inventoryReservation.findMany.mockResolvedValue([
      {
        id: 'reservation-a',
        productId: 'product-a',
        quantity: 2,
        status: InventoryReservationStatus.EXPIRED,
      },
    ]);

    await expect(
      service.releaseInTransaction(tx as never, 'order-id', 'RELEASED'),
    ).resolves.toBeUndefined();
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('releases only the selected seller products and records each release once', async () => {
    tx.inventoryReservation.findMany.mockResolvedValue([
      {
        id: 'reservation-a',
        productId: 'product-a',
        quantity: 2,
        status: InventoryReservationStatus.RESERVED,
      },
    ]);
    tx.$queryRaw.mockResolvedValue([{ id: 'inventory-a' }]);
    tx.inventoryReservation.updateMany.mockResolvedValue({ count: 1 });

    await service.releaseProductsInTransaction(
      tx as never,
      'order-id',
      ['product-a'],
    );

    expect(tx.inventoryReservation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { orderId: 'order-id', productId: { in: ['product-a'] } },
      }),
    );
    expect(tx.$queryRaw).toHaveBeenCalledTimes(2);
    expect(tx.inventoryReservation.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['reservation-a'] },
        status: InventoryReservationStatus.RESERVED,
      },
      data: {
        status: InventoryReservationStatus.RELEASED,
        releasedAt: expect.any(Date),
      },
    });
  });

  it('does not release inventory twice when a reservation is already terminal', async () => {
    tx.inventoryReservation.findMany.mockResolvedValue([
      {
        id: 'reservation-released',
        productId: 'product-a',
        quantity: 2,
        status: InventoryReservationStatus.RELEASED,
      },
      {
        id: 'reservation-expired',
        productId: 'product-b',
        quantity: 1,
        status: InventoryReservationStatus.EXPIRED,
      },
    ]);

    await expect(
      service.releaseInTransaction(tx as never, 'order-id', 'RELEASED'),
    ).resolves.toBeUndefined();
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.inventoryReservation.updateMany).not.toHaveBeenCalled();
  });
});
