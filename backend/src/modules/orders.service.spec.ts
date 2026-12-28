import { NotFoundException } from '@nestjs/common';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { InventoryReservationService } from './inventory-reservation.service';
import { OrdersQueryDto } from './dto/orders-query.dto';
import { OrdersService } from './orders.service';

const sellerUserId = '00000000-0000-4000-8000-000000000001';
const sellerId = '00000000-0000-4000-8000-000000000002';
const customerUserId = '00000000-0000-4000-8000-000000000003';
const customerId = '00000000-0000-4000-8000-000000000004';
const orderId = '00000000-0000-4000-8000-000000000005';
const sellerOrderId = '00000000-0000-4000-8000-000000000006';
const productId = '00000000-0000-4000-8000-000000000007';

type MockTransaction = {
  $queryRaw: jest.Mock;
  sellerOrder: {
    findFirst: jest.Mock;
    updateMany: jest.Mock;
    findMany: jest.Mock;
  };
  order: { update: jest.Mock };
  payment: { updateMany: jest.Mock };
  auditLog: { create: jest.Mock };
};

type MockPrisma = {
  sellerProfile: { findUnique: jest.Mock };
  customerProfile: { findUnique: jest.Mock };
  sellerOrder: {
    count: jest.Mock;
    findMany: jest.Mock;
    findFirst: jest.Mock;
    groupBy: jest.Mock;
  };
  order: { count: jest.Mock; findMany: jest.Mock; findFirst: jest.Mock };
  auditLog: { findMany: jest.Mock };
  $transaction: jest.Mock;
};

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: MockPrisma;
  let tx: MockTransaction;
  let reservations: Record<string, jest.Mock>;

  beforeEach(() => {
    tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: orderId }]),
      sellerOrder: {
        findFirst: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findMany: jest.fn().mockResolvedValue([
          { status: OrderStatus.CANCELLED },
          { status: OrderStatus.PLACED },
        ]),
      },
      order: { update: jest.fn() },
      payment: { updateMany: jest.fn() },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    };
    prisma = {
      sellerProfile: {
        findUnique: jest.fn().mockResolvedValue({ id: sellerId }),
      },
      customerProfile: {
        findUnique: jest.fn().mockResolvedValue({ id: customerId }),
      },
      sellerOrder: {
        count: jest.fn().mockResolvedValue(1),
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        groupBy: jest.fn().mockResolvedValue([
          { status: OrderStatus.PLACED, _count: { _all: 1 } },
        ]),
      },
      order: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
      },
      auditLog: { findMany: jest.fn().mockResolvedValue([]) },
      $transaction: jest.fn(
        (callback: (transaction: MockTransaction) => unknown) => callback(tx),
      ),
    };
    reservations = {
      expireReservations: jest.fn().mockResolvedValue(0),
      releaseProductsInTransaction: jest.fn().mockResolvedValue(undefined),
    };
    service = new OrdersService(
      prisma as unknown as PrismaService,
      reservations as unknown as InventoryReservationService,
    );
  });

  it('scopes seller order queries to the authenticated seller and paginates results', async () => {
    const record = {
      id: sellerOrderId,
      orderId,
      sellerId,
      status: OrderStatus.PLACED,
      fulfillmentMode: 'SELLER_DELIVERY',
      subtotal: '25.50',
      order: {
        id: orderId,
        orderNumber: 'GB-ORDER-0001',
        status: OrderStatus.PLACED,
        paymentStatus: PaymentStatus.PENDING,
        createdAt: new Date('2026-12-23T09:00:00.000Z'),
        customer: { user: { name: 'Synthetic Customer' } },
        address: { line1: 'Test Street', city: 'Hyderabad' },
      },
      seller: { user: { name: 'Synthetic Seller A' } },
      items: [{
        id: '00000000-0000-4000-8000-000000000008',
        productId,
        productName: 'Synthetic product A',
        variantName: null,
        quantity: 1,
        unitPrice: '25.50',
        lineTotal: '25.50',
        product: {
          business: { name: 'Synthetic Shop A' },
          images: [{ id: 'image-a', url: '/synthetic-a.png' }],
        },
        variant: null,
      }],
    };
    prisma.sellerOrder.findMany.mockResolvedValue([record]);

    const result = await service.listSellerOrders(
      sellerUserId,
      Object.assign(new OrdersQueryDto(), {
        page: 2,
        limit: 5,
        status: OrderStatus.PLACED,
        q: 'GB-ORDER',
      }),
    );

    expect(prisma.sellerOrder.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { sellerId },
            { status: OrderStatus.PLACED },
          ]),
        }),
        skip: 5,
        take: 5,
      }),
    );
    expect(result.pagination).toEqual({ page: 2, limit: 5, total: 1, pages: 1 });
    expect(result.items[0]).toMatchObject({
      id: sellerOrderId,
      orderNumber: 'GB-ORDER-0001',
      subtotal: 25.5,
      items: [{ productId, name: 'Synthetic product A' }],
    });
    expect(result.items[0]).not.toHaveProperty('total');
  });

  it('returns not found when a seller requests another seller order', async () => {
    prisma.sellerOrder.findFirst.mockResolvedValue(null);

    await expect(
      service.getSellerOrder(sellerUserId, sellerOrderId),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.sellerOrder.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: sellerOrderId, sellerId },
      }),
    );
  });

  it('rejects only this seller group and releases only its reserved products', async () => {
    prisma.sellerOrder.findFirst.mockResolvedValue({
      id: sellerOrderId,
      orderId,
    });
    tx.sellerOrder.findFirst.mockResolvedValue({
      id: sellerOrderId,
      orderId,
      status: OrderStatus.PLACED,
      order: {
        status: OrderStatus.PLACED,
        paymentStatus: PaymentStatus.PENDING,
      },
      items: [{ productId }],
    });

    const result = await service.rejectSellerOrder(
      sellerUserId,
      sellerOrderId,
      'Synthetic stock discrepancy',
    );

    expect(reservations.releaseProductsInTransaction).toHaveBeenCalledWith(
      tx,
      orderId,
      [productId],
    );
    expect(tx.sellerOrder.updateMany).toHaveBeenCalledWith({
      where: {
        id: sellerOrderId,
        sellerId,
        status: OrderStatus.PLACED,
      },
      data: { status: OrderStatus.CANCELLED },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: sellerUserId,
        action: 'Seller order rejected',
        record: sellerOrderId,
        details: 'Synthetic stock discrepancy',
      },
    });
    expect(tx.order.update).toHaveBeenCalledWith({
      where: { id: orderId },
      data: { status: OrderStatus.PLACED },
    });
    expect(result).toMatchObject({
      sellerOrderId,
      status: 'cancelled',
      allSellerOrdersCancelled: false,
    });
  });

  it('does not release reservations for a payment-pending order after its state changed', async () => {
    prisma.sellerOrder.findFirst.mockResolvedValue({
      id: sellerOrderId,
      orderId,
    });
    tx.sellerOrder.findFirst.mockResolvedValue({
      id: sellerOrderId,
      orderId,
      status: OrderStatus.CONFIRMED,
      order: {
        status: OrderStatus.CONFIRMED,
        paymentStatus: PaymentStatus.PENDING,
      },
      items: [{ productId }],
    });

    await expect(
      service.rejectSellerOrder(
        sellerUserId,
        sellerOrderId,
        'Synthetic stock discrepancy',
      ),
    ).rejects.toThrow('Only a pending, unpaid seller order can be rejected.');
    expect(reservations.releaseProductsInTransaction).not.toHaveBeenCalled();
    expect(tx.sellerOrder.updateMany).not.toHaveBeenCalled();
  });

  it('scopes customer order detail by the authenticated customer profile', async () => {
    prisma.order.findFirst.mockResolvedValue(null);

    await expect(
      service.getCustomerOrder(customerUserId, orderId),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: orderId, customerId },
      }),
    );
  });
});
