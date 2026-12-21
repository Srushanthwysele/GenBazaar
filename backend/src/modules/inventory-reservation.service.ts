import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import {
  InventoryReservationStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

export type ReservationItem = {
  productId: string;
  quantity: number;
};

@Injectable()
export class InventoryReservationService {
  constructor(private readonly prisma: PrismaService) {}

  async reserveInTransaction(
    tx: Prisma.TransactionClient,
    orderId: string,
    items: ReservationItem[],
    expiresAt: Date,
  ): Promise<void> {
    for (const item of items) {
      const updated = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        UPDATE "Inventory"
        SET "reserved" = "reserved" + ${item.quantity}
        WHERE "productId" = ${item.productId}::uuid
          AND "quantity" - "reserved" >= ${item.quantity}
        RETURNING "id"
      `);
      if (updated.length !== 1) {
        throw new BadRequestException(
          `Insufficient stock for product ${item.productId}.`,
        );
      }
    }

    await tx.inventoryReservation.createMany({
      data: items.map((item) => ({
        orderId,
        productId: item.productId,
        quantity: item.quantity,
        status: InventoryReservationStatus.RESERVED,
        expiresAt,
      })),
    });
  }

  async confirmInTransaction(
    tx: Prisma.TransactionClient,
    orderId: string,
  ): Promise<void> {
    await tx.$queryRaw(Prisma.sql`
      SELECT 1 AS locked
      WHERE pg_advisory_xact_lock(hashtext(${orderId})) IS NULL
    `);
    const reservations = await tx.inventoryReservation.findMany({
      where: { orderId },
      select: {
        id: true,
        productId: true,
        quantity: true,
        status: true,
      },
    });
    if (!reservations.length) {
      throw new ConflictException('No inventory reservation exists.');
    }
    if (
      reservations.every(
        (reservation) =>
          reservation.status === InventoryReservationStatus.CONFIRMED,
      )
    ) {
      return;
    }
    if (
      reservations.some(
        (reservation) =>
          reservation.status !== InventoryReservationStatus.RESERVED,
      )
    ) {
      throw new ConflictException(
        'The inventory reservation is no longer active.',
      );
    }

    const confirmedAt = new Date();
    for (const reservation of reservations) {
      const updated = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        UPDATE "Inventory"
        SET "quantity" = "quantity" - ${reservation.quantity},
            "reserved" = "reserved" - ${reservation.quantity}
        WHERE "productId" = ${reservation.productId}::uuid
          AND "quantity" >= ${reservation.quantity}
          AND "reserved" >= ${reservation.quantity}
        RETURNING "id"
      `);
      if (updated.length !== 1) {
        throw new ConflictException(
          'Inventory changed before payment confirmation.',
        );
      }
    }
    await tx.inventoryReservation.updateMany({
      where: {
        orderId,
        status: InventoryReservationStatus.RESERVED,
      },
      data: {
        status: InventoryReservationStatus.CONFIRMED,
        confirmedAt,
      },
    });
  }

  async releaseInTransaction(
    tx: Prisma.TransactionClient,
    orderId: string,
    status: 'RELEASED' | 'EXPIRED',
  ): Promise<void> {
    await tx.$queryRaw(Prisma.sql`
      SELECT 1 AS locked
      WHERE pg_advisory_xact_lock(hashtext(${orderId})) IS NULL
    `);
    const reservations = await tx.inventoryReservation.findMany({
      where: { orderId },
      select: {
        id: true,
        productId: true,
        quantity: true,
        status: true,
      },
    });
    if (!reservations.length) {
      throw new ConflictException('No inventory reservation exists.');
    }
    if (
      reservations.every(
        (reservation) =>
          reservation.status === status ||
          (status === InventoryReservationStatus.RELEASED &&
            reservation.status === InventoryReservationStatus.EXPIRED),
      )
    ) {
      return;
    }
    if (
      reservations.some(
        (reservation) =>
          reservation.status !== InventoryReservationStatus.RESERVED,
      )
    ) {
      throw new ConflictException(
        'The inventory reservation cannot be released.',
      );
    }

    const releasedAt = new Date();
    for (const reservation of reservations) {
      const updated = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        UPDATE "Inventory"
        SET "reserved" = "reserved" - ${reservation.quantity}
        WHERE "productId" = ${reservation.productId}::uuid
          AND "reserved" >= ${reservation.quantity}
        RETURNING "id"
      `);
      if (updated.length !== 1) {
        throw new ConflictException(
          'Inventory changed before reservation release.',
        );
      }
    }
    await tx.inventoryReservation.updateMany({
      where: {
        orderId,
        status: InventoryReservationStatus.RESERVED,
      },
      data: {
        status,
        releasedAt,
      },
    });
  }

  async expireReservations(): Promise<number> {
    const now = new Date();
    const expired = await this.prisma.inventoryReservation.findMany({
      where: {
        status: InventoryReservationStatus.RESERVED,
        expiresAt: { lte: now },
      },
      select: { orderId: true },
      distinct: ['orderId'],
    });
    let expiredOrders = 0;
    for (const reservation of expired) {
      try {
        await this.prisma.$transaction(async (tx) => {
          await tx.$queryRaw(Prisma.sql`
            SELECT 1 AS locked
            WHERE pg_advisory_xact_lock(hashtext(${reservation.orderId})) IS NULL
          `);
          const active = await tx.inventoryReservation.findMany({
            where: {
              orderId: reservation.orderId,
              status: InventoryReservationStatus.RESERVED,
              expiresAt: { lte: now },
            },
            select: { id: true },
          });
          if (!active.length) {
            return;
          }
          await this.releaseInTransaction(
            tx,
            reservation.orderId,
            InventoryReservationStatus.EXPIRED,
          );
          await tx.order.update({
            where: { id: reservation.orderId },
            data: {
              status: OrderStatus.CANCELLED,
              paymentStatus: PaymentStatus.FAILED,
            },
          });
          await tx.payment.updateMany({
            where: {
              orderId: reservation.orderId,
              status: PaymentStatus.PENDING,
            },
            data: { status: PaymentStatus.FAILED },
          });
        });
        expiredOrders += 1;
      } catch (error) {
        if (!(error instanceof ConflictException)) {
          throw error;
        }
      }
    }
    return expiredOrders;
  }
}
