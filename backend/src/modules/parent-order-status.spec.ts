import { OrderStatus } from '@prisma/client';
import { updateParentOrderStatus } from './parent-order-status';

describe('updateParentOrderStatus', () => {
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: 'order-id' }]),
    sellerOrder: { findMany: jest.fn() },
    order: { update: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    [[OrderStatus.PLACED, OrderStatus.PLACED], OrderStatus.PLACED],
    [[OrderStatus.PROCESSING, OrderStatus.PROCESSING], OrderStatus.PROCESSING],
    [[OrderStatus.SHIPPED, OrderStatus.PROCESSING], OrderStatus.PROCESSING],
    [[OrderStatus.DELIVERED, OrderStatus.SHIPPED], OrderStatus.SHIPPED],
    [[OrderStatus.DELIVERED, OrderStatus.DELIVERED], OrderStatus.DELIVERED],
    [[OrderStatus.CANCELLED, OrderStatus.PROCESSING], OrderStatus.PROCESSING],
    [[OrderStatus.CANCELLED, OrderStatus.SHIPPED], OrderStatus.SHIPPED],
    [[OrderStatus.CANCELLED, OrderStatus.CANCELLED], OrderStatus.CANCELLED],
    [[OrderStatus.REFUNDED, OrderStatus.REFUNDED], OrderStatus.REFUNDED],
  ])('aggregates %j as %s', async (statuses, expected) => {
    tx.sellerOrder.findMany.mockResolvedValue(
      (statuses as OrderStatus[]).map((status) => ({ status })),
    );

    await expect(
      updateParentOrderStatus(tx as never, 'order-id'),
    ).resolves.toBe(expected);

    expect(tx.order.update).toHaveBeenCalledWith({
      where: { id: 'order-id' },
      data: { status: expected },
    });
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
  });
});
