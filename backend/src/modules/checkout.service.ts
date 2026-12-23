import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FulfillmentMode,
  InventoryReservationStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { CheckoutDto } from './dto/checkout.dto';
import { InventoryReservationService } from './inventory-reservation.service';
import { PUBLISHED_PRODUCT_FILTER } from './published-product-filter';

@Injectable()
export class CheckoutService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CheckoutService.name);
  private expirationTimer?: NodeJS.Timeout;
  private readonly reservationTtlSeconds: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly reservations: InventoryReservationService,
    config: ConfigService,
  ) {
    this.reservationTtlSeconds = config.get<number>(
      'INVENTORY_RESERVATION_TTL_SECONDS',
      900,
    );
  }

  onModuleInit(): void {
    void this.reservations.expireReservations().catch((error) => {
      this.logger.error(
        'Could not recover expired inventory reservations.',
        error,
      );
    });
    this.expirationTimer = setInterval(() => {
      void this.reservations.expireReservations().catch((error) => {
        this.logger.error('Could not expire inventory reservations.', error);
      });
    }, 60_000);
    this.expirationTimer.unref();
  }

  onModuleDestroy(): void {
    if (this.expirationTimer) {
      clearInterval(this.expirationTimer);
    }
  }

  async getCheckout(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        customer: { is: { userId } },
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        items: {
          select: {
            productId: true,
            productName: true,
            quantity: true,
            unitPrice: true,
          },
        },
        inventoryReservations: {
          select: {
            status: true,
            expiresAt: true,
          },
        },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    const reservation = order.inventoryReservations[0];
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status.toLowerCase(),
      paymentStatus: order.paymentStatus.toLowerCase(),
      placedAt: order.createdAt,
      items: order.items.map((item) => ({
        productId: item.productId,
        name: item.productName,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
      })),
      reservationStatus: reservation?.status.toLowerCase() ?? null,
      reservationExpiresAt: reservation?.expiresAt ?? null,
    };
  }

  async createCheckout(userId: string, input: CheckoutDto) {
    await this.reservations.expireReservations();
    const profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new BadRequestException('A customer account is required.');
    }

    const address = await this.prisma.address.findFirst({
      where: { id: input.addressId, userId },
      select: { id: true },
    });
    if (!address) {
      throw new NotFoundException('Delivery address not found.');
    }

    const requested = new Map<string, number>();
    for (const item of input.items) {
      requested.set(
        item.productId,
        (requested.get(item.productId) ?? 0) + item.quantity,
      );
    }
    const productIds = [...requested.keys()];
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        ...PUBLISHED_PRODUCT_FILTER,
      },
      select: {
        id: true,
        name: true,
        price: true,
        businessId: true,
        business: {
          select: {
            sellerId: true,
          },
        },
      },
    });
    if (products.length !== productIds.length) {
      throw new BadRequestException('One or more products are unavailable.');
    }

    const subtotal = products.reduce(
      (sum, product) =>
        sum + Number(product.price) * (requested.get(product.id) ?? 0),
      0,
    );
    const orderId = randomUUID();
    const paymentId = randomUUID();
    const orderNumber = `GB-${randomUUID().slice(0, 8).toUpperCase()}`;
    const expiresAt = new Date(Date.now() + this.reservationTtlSeconds * 1_000);

    await this.prisma.$transaction(async (tx) => {
      if (input.expectedCartUpdatedAt) {
        const cart = await tx.cart.findUnique({
          where: { customerId: profile.id },
          select: { id: true },
        });
        if (!cart) {
          throw new ConflictException(
            'Your cart changed. Refresh it before checking out.',
          );
        }

        await tx.$queryRaw<{ id: string }[]>`
          SELECT "id" FROM "Cart" WHERE "id" = ${cart.id}::uuid FOR UPDATE
        `;
        const lockedCart = await tx.cart.findUniqueOrThrow({
          where: { id: cart.id },
          select: { id: true, updatedAt: true },
        });
        if (
          new Date(input.expectedCartUpdatedAt).getTime() !==
          lockedCart.updatedAt.getTime()
        ) {
          throw new ConflictException(
            'Your cart changed on another device. Refresh it before checking out.',
          );
        }

        const storedItems = await tx.cartItem.findMany({
          where: {
            cartId: cart.id,
            productId: { in: productIds },
            variantId: null,
          },
          select: { productId: true, quantity: true },
        });
        if (
          storedItems.length !== requested.size ||
          [...requested].some(([productId, quantity]) => {
            const stored = storedItems.find(
              (item) => item.productId === productId,
            );
            return !stored || stored.quantity !== quantity;
          })
        ) {
          throw new ConflictException(
            'Your cart quantities changed. Refresh it before checking out.',
          );
        }

        await tx.cartItem.deleteMany({
          where: {
            cartId: cart.id,
            productId: { in: productIds },
            variantId: null,
          },
        });
        await tx.cart.update({
          where: { id: cart.id },
          data: {
            updatedAt: new Date(
              Math.max(Date.now(), lockedCart.updatedAt.getTime() + 1),
            ),
          },
        });
      }

      await tx.order.create({
        data: {
          id: orderId,
          orderNumber,
          customerId: profile.id,
          addressId: address.id,
          status: OrderStatus.PLACED,
          paymentStatus: PaymentStatus.PENDING,
          subtotal: new Prisma.Decimal(subtotal),
          deliveryFee: new Prisma.Decimal(0),
          discount: new Prisma.Decimal(0),
          total: new Prisma.Decimal(subtotal),
        },
      });

      const sellerIds = [
        ...new Set(products.map((product) => product.business.sellerId)),
      ];
      const sellerOrderIds = new Map<string, string>();
      for (const sellerId of sellerIds) {
        const sellerOrderId = randomUUID();
        sellerOrderIds.set(sellerId, sellerOrderId);
        const sellerSubtotal = products
          .filter((product) => product.business.sellerId === sellerId)
          .reduce(
            (sum, product) =>
              sum + Number(product.price) * (requested.get(product.id) ?? 0),
            0,
          );
        await tx.sellerOrder.create({
          data: {
            id: sellerOrderId,
            orderId,
            sellerId,
            status: OrderStatus.PLACED,
            fulfillmentMode: FulfillmentMode.SELLER_DELIVERY,
            subtotal: new Prisma.Decimal(sellerSubtotal),
          },
        });
      }

      await tx.orderItem.createMany({
        data: products.map((product) => {
          const quantity = requested.get(product.id) ?? 0;
          const unitPrice = Number(product.price);
          return {
            id: randomUUID(),
            orderId,
            sellerOrderId: sellerOrderIds.get(
              product.business.sellerId,
            ) as string,
            productId: product.id,
            productName: product.name,
            unitPrice: new Prisma.Decimal(unitPrice),
            quantity,
            lineTotal: new Prisma.Decimal(unitPrice * quantity),
          };
        }),
      });

      await this.reservations.reserveInTransaction(
        tx,
        orderId,
        [...requested.entries()].map(([productId, quantity]) => ({
          productId,
          quantity,
        })),
        expiresAt,
      );

      await tx.payment.create({
        data: {
          id: paymentId,
          orderId,
          provider: 'pending',
          amount: new Prisma.Decimal(subtotal),
          status: PaymentStatus.PENDING,
        },
      });
    });

    return {
      orderId,
      orderNumber,
      paymentId,
      reservationExpiresAt: expiresAt,
      subtotal,
      total: subtotal,
    };
  }

  async cancelCheckout(
    userId: string,
    orderId: string,
    reason = 'Customer cancelled before payment was verified.',
  ) {
    await this.reservations.expireReservations();
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        customer: { is: { userId } },
      },
      select: { id: true, status: true, paymentStatus: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    if (order.status === OrderStatus.CONFIRMED) {
      throw new BadRequestException(
        'A confirmed order cannot be cancelled by this workflow.',
      );
    }
    if (order.status === OrderStatus.CANCELLED) {
      return { orderId, status: 'cancelled', idempotent: true };
    }
    if (
      order.status !== OrderStatus.PLACED ||
      order.paymentStatus !== PaymentStatus.PENDING
    ) {
      throw new ConflictException(
        'Only an unpaid order with an active reservation can be cancelled here.',
      );
    }

    const cancellationReason = reason.trim();
    if (!cancellationReason) {
      throw new BadRequestException('A cancellation reason is required.');
    }
    let idempotent = false;

    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`
        SELECT "id" FROM "Order" WHERE "id" = ${orderId}::uuid FOR UPDATE
      `);
      const current = await tx.order.findFirst({
        where: {
          id: orderId,
          customer: { is: { userId } },
        },
        select: { status: true, paymentStatus: true },
      });
      if (!current) {
        throw new NotFoundException('Order not found.');
      }
      if (current.status === OrderStatus.CANCELLED) {
        idempotent = true;
        return;
      }
      if (
        current.status !== OrderStatus.PLACED ||
        current.paymentStatus !== PaymentStatus.PENDING
      ) {
        throw new ConflictException(
          'Only an unpaid order with an active reservation can be cancelled here.',
        );
      }
      await this.reservations.releaseInTransaction(
        tx,
        orderId,
        InventoryReservationStatus.RELEASED,
      );
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.CANCELLED,
          paymentStatus: PaymentStatus.FAILED,
        },
      });
      await tx.sellerOrder.updateMany({
        where: { orderId },
        data: { status: OrderStatus.CANCELLED },
      });
      await tx.payment.updateMany({
        where: { orderId, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.FAILED },
      });
      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'Customer cancelled pending checkout',
          record: orderId,
          details: cancellationReason,
        },
      });
    });
    return { orderId, status: 'cancelled', ...(idempotent ? { idempotent } : {}) };
  }
}
