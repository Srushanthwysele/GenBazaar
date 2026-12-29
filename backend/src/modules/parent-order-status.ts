import { ConflictException } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';

const ORDER_STATUS_PROGRESS: Record<OrderStatus, number> = {
  [OrderStatus.PLACED]: 0,
  [OrderStatus.CONFIRMED]: 1,
  [OrderStatus.PROCESSING]: 2,
  [OrderStatus.READY_FOR_PICKUP]: 3,
  [OrderStatus.SHIPPED]: 4,
  [OrderStatus.DELIVERED]: 5,
  [OrderStatus.REFUNDED]: 6,
  [OrderStatus.CANCELLED]: -1,
};

export async function updateParentOrderStatus(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<OrderStatus> {
  await tx.$queryRaw(Prisma.sql`
    SELECT "id" FROM "Order" WHERE "id" = ${orderId}::uuid FOR UPDATE
  `);

  const sellerOrders = await tx.sellerOrder.findMany({
    where: { orderId },
    select: { status: true },
  });
  if (!sellerOrders.length) {
    throw new ConflictException(
      'Cannot aggregate an order without seller orders.',
    );
  }

  const activeStatuses = sellerOrders
    .map(({ status }) => status)
    .filter((status) => status !== OrderStatus.CANCELLED);
  const parentStatus = activeStatuses.length
    ? activeStatuses.reduce((leastAdvanced, status) =>
        ORDER_STATUS_PROGRESS[status] < ORDER_STATUS_PROGRESS[leastAdvanced]
          ? status
          : leastAdvanced,
      )
    : OrderStatus.CANCELLED;

  await tx.order.update({
    where: { id: orderId },
    data: { status: parentStatus },
  });
  return parentStatus;
}
