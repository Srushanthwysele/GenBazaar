import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BusinessStatus,
  FulfillmentMode,
  OrderStatus,
  PaymentStatus,
  Prisma,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { DeliveryService } from './delivery.service';
import { CheckoutQuoteDto, CreateCheckoutOrderDto } from './dto/checkout.dto';

const PRODUCT_INCLUDE = {
  business: true,
  images: { orderBy: { sortOrder: 'asc' } },
  inventory: true,
  variants: { include: { inventory: true } },
} satisfies Prisma.ProductInclude;

const ORDER_INCLUDE = {
  customer: { include: { user: true } },
  address: true,
  items: {
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: 'asc' } },
          business: true,
        },
      },
    },
  },
  payments: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.OrderInclude;

type CheckoutProduct = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_INCLUDE;
}>;
type CheckoutLine = {
  product: CheckoutProduct;
  variant: CheckoutProduct['variants'][number] | null;
  inventoryId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};
type CheckoutOrderRecord = Prisma.OrderGetPayload<{
  include: typeof ORDER_INCLUDE;
}>;

@Injectable()
export class CheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly deliveryService: DeliveryService,
  ) {}

  options(pinCode?: string) {
    const delivery = this.deliveryService.options(pinCode);
    const codEnabled =
      this.config.get<string>('CASH_ON_DELIVERY_ENABLED')?.toLowerCase() ===
      'true';

    return {
      delivery,
      paymentMethods: [
        {
          id: 'UPI',
          label: 'UPI',
          available: false,
          reason: 'A UPI payment provider is not configured.',
        },
        {
          id: 'CARD',
          label: 'Debit or credit card',
          available: false,
          reason: 'A card payment provider is not configured.',
        },
        {
          id: 'NET_BANKING',
          label: 'Net banking',
          available: false,
          reason: 'A net banking payment provider is not configured.',
        },
        {
          id: 'GIFT_CARD',
          label: 'Gift card',
          available: false,
          reason: 'Gift card redemption is not configured for checkout.',
        },
        {
          id: 'CASH_ON_DELIVERY',
          label: 'Cash on delivery',
          available: codEnabled && delivery.serviceable,
          reason: !codEnabled
            ? 'Cash on delivery is not enabled.'
            : !delivery.serviceable
              ? 'Choose a serviceable delivery address first.'
              : '',
        },
      ],
    };
  }

  async quote(userId: string, input: CheckoutQuoteDto) {
    return this.prisma.$transaction((tx) =>
      this.buildQuote(tx, userId, input),
    );
  }

  async createOrder(userId: string, input: CreateCheckoutOrderDto) {
    const existing = await this.findByRequestId(userId, input.requestId);
    if (existing) return this.toClientOrder(existing);

    if (
      this.config.get<string>('CASH_ON_DELIVERY_ENABLED')?.toLowerCase() !==
      'true'
    ) {
      throw new ServiceUnavailableException(
        'Cash on delivery is not currently available.',
      );
    }
    if (input.paymentMethod !== 'CASH_ON_DELIVERY') {
      throw new UnprocessableEntityException(
        'Choose an available payment method.',
      );
    }

    try {
      const orderId = randomUUID();
      const orderNumber = `DM-${orderId.replaceAll('-', '').slice(0, 12).toUpperCase()}`;
      const created = await this.prisma.$transaction(
        async (tx) => {
          const quote = await this.buildQuote(tx, userId, input);
          for (const line of quote.lines) {
            const reserved = await tx.$executeRaw(
              Prisma.sql`UPDATE "Inventory"
                SET "reserved" = "reserved" + ${line.quantity}
                WHERE "id" = ${line.inventoryId}::uuid
                  AND "quantity" - "reserved" >= ${line.quantity}`,
            );
            if (reserved !== 1) {
              throw new UnprocessableEntityException(
                `${line.product.name} no longer has enough stock. Review your cart and try again.`,
              );
            }
          }

          await tx.order.create({
            data: {
              id: orderId,
              orderNumber,
              checkoutRequestId: input.requestId,
              customerId: quote.customerProfileId,
              addressId: quote.address.id,
              deliveryName: input.recipientName.trim(),
              deliveryPhone: input.recipientPhone,
              status: OrderStatus.PLACED,
              paymentStatus: PaymentStatus.PENDING,
              subtotal: new Prisma.Decimal(quote.summary.subtotal),
              deliveryFee: new Prisma.Decimal(quote.summary.deliveryFee),
              discount: new Prisma.Decimal(0),
              total: new Prisma.Decimal(quote.summary.total),
            },
          });

          const sellerLines = new Map<string, CheckoutLine[]>();
          for (const line of quote.lines) {
            const sellerId = line.product.business.sellerId;
            sellerLines.set(sellerId, [
              ...(sellerLines.get(sellerId) ?? []),
              line,
            ]);
          }

          for (const [sellerId, lines] of sellerLines) {
            const sellerOrder = await tx.sellerOrder.create({
              data: {
                orderId,
                sellerId,
                status: OrderStatus.PLACED,
                fulfillmentMode: FulfillmentMode.SELLER_DELIVERY,
                subtotal: new Prisma.Decimal(
                  lines.reduce((sum, line) => sum + line.lineTotal, 0),
                ),
              },
            });
            await tx.orderItem.createMany({
              data: lines.map((line) => ({
                orderId,
                sellerOrderId: sellerOrder.id,
                productId: line.product.id,
                variantId: line.variant?.id ?? null,
                productName: line.product.name,
                variantName: line.variant?.name ?? null,
                unitPrice: new Prisma.Decimal(line.unitPrice),
                quantity: line.quantity,
                lineTotal: new Prisma.Decimal(line.lineTotal),
              })),
            });
          }

          await tx.payment.create({
            data: {
              orderId,
              provider: 'CASH_ON_DELIVERY',
              amount: new Prisma.Decimal(quote.summary.total),
              status: PaymentStatus.PENDING,
            },
          });

          return tx.order.findUniqueOrThrow({
            where: { id: orderId },
            include: ORDER_INCLUDE,
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      return this.toClientOrder(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const duplicate = await this.findByRequestId(userId, input.requestId);
        if (duplicate) return this.toClientOrder(duplicate);
        throw new ConflictException(
          'This checkout request could not be completed. Please try again.',
        );
      }
      throw error;
    }
  }

  private async buildQuote(
    tx: Prisma.TransactionClient,
    userId: string,
    input: CheckoutQuoteDto,
  ) {
    if (input.couponCode?.trim()) {
      throw new UnprocessableEntityException(
        'Coupons are not currently configured for account checkout.',
      );
    }

    const customer = await tx.customerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!customer) {
      throw new UnprocessableEntityException(
        'A customer account is required to place an order.',
      );
    }

    const address = await tx.address.findFirst({
      where: { id: input.addressId, userId },
    });
    if (!address) {
      throw new NotFoundException(
        'Choose a saved delivery address belonging to your account.',
      );
    }
    const delivery = this.options(address.postalCode).delivery;
    if (!delivery.serviceable || delivery.fee === null) {
      throw new UnprocessableEntityException(delivery.message);
    }

    const keys = new Set<string>();
    for (const item of input.items) {
      const key = `${item.productId}:${item.variantId ?? ''}`;
      if (keys.has(key)) {
        throw new BadRequestException(
          'Each product variant must appear only once in the checkout request.',
        );
      }
      keys.add(key);
    }

    const products = await tx.product.findMany({
      where: {
        id: { in: input.items.map((item) => item.productId) },
        status: ProductStatus.APPROVED,
        business: {
          is: {
            status: BusinessStatus.ACTIVE,
            seller: {
              is: {
                verificationStatus: VerificationStatus.APPROVED,
                user: { is: { status: UserStatus.ACTIVE } },
              },
            },
          },
        },
        category: { is: { active: true } },
      },
      include: PRODUCT_INCLUDE,
    });
    const productById = new Map(products.map((product) => [product.id, product]));
    const lines: CheckoutLine[] = input.items.map((item) => {
      const product = productById.get(item.productId);
      if (!product) {
        throw new NotFoundException(
          'A product in your cart is no longer available.',
        );
      }
      const variant = item.variantId
        ? product.variants.find((entry) => entry.id === item.variantId) ?? null
        : null;
      if (item.variantId && !variant) {
        throw new UnprocessableEntityException(
          `${product.name} has an invalid or unavailable variant.`,
        );
      }
      if (!item.variantId && product.variants.length > 0) {
        throw new UnprocessableEntityException(
          `Choose an available option for ${product.name}.`,
        );
      }
      const inventory = variant?.inventory ?? product.inventory;
      if (!inventory) {
        throw new UnprocessableEntityException(
          `${product.name} is currently out of stock.`,
        );
      }
      const available = Math.max(0, inventory.quantity - inventory.reserved);
      if (item.quantity > available) {
        throw new UnprocessableEntityException(
          available > 0
            ? `Only ${available} of ${product.name} are available.`
            : `${product.name} is currently out of stock.`,
        );
      }
      const unitPrice = Number(variant?.price ?? product.price);
      return {
        product,
        variant,
        inventoryId: inventory.id,
        quantity: item.quantity,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
      };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const total = subtotal + delivery.fee;

    return {
      customerProfileId: customer.id,
      address,
      lines,
      summary: {
        price: subtotal,
        subtotal,
        discount: 0,
        couponDiscount: 0,
        deliveryDiscount: 0,
        deliveryFee: delivery.fee,
        platformFee: 0,
        handlingFee: 0,
        convenienceFee: 0,
        total,
        savings: 0,
      },
      delivery: {
        fee: delivery.fee,
        estimatedDays: delivery.estimatedDays,
        estimatedDate: new Date(
          Date.now() + delivery.estimatedDays! * 24 * 60 * 60 * 1000,
        ).toISOString(),
      },
    };
  }

  private async findByRequestId(userId: string, requestId: string) {
    return this.prisma.order.findFirst({
      where: {
        checkoutRequestId: requestId,
        customer: { is: { userId } },
      },
      include: ORDER_INCLUDE,
    });
  }

  private toClientOrder(order: CheckoutOrderRecord) {
    const days = this.deliveryService.getEstimatedDays();
    const summary = {
      price: Number(order.subtotal),
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      couponDiscount: 0,
      deliveryDiscount: 0,
      deliveryFee: Number(order.deliveryFee),
      platformFee: 0,
      handlingFee: 0,
      convenienceFee: 0,
      total: Number(order.total),
      savings: Number(order.discount),
    };
    const deliveryDate = new Date(
      order.createdAt.getTime() + days * 24 * 60 * 60 * 1000,
    ).toISOString();
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      placedAt: order.createdAt.toISOString(),
      customerId: order.customer.userId,
      customerName: order.deliveryName ?? order.customer.user.name,
      mobile: order.deliveryPhone ?? order.customer.user.phone ?? '',
      address: [
        order.address.line1,
        order.address.line2,
        order.address.landmark,
      ]
        .filter(Boolean)
        .join(', '),
      deliveryCity: `${order.address.city}, ${order.address.state}`,
      pincode: order.address.postalCode,
      deliveryOption: 'seller',
      deliveryDate,
      paymentMethod: 'Cash on delivery',
      paymentStatus:
        order.payments[0]?.status === PaymentStatus.PENDING
          ? 'Pending - cash on delivery'
          : order.payments[0]?.status ?? order.paymentStatus,
      status: order.status,
      fulfilmentStatus: order.status.toLowerCase(),
      statusHistory: [
        {
          key: 'placed',
          label: 'Order Placed',
          at: order.createdAt.toISOString(),
        },
      ],
      summary,
      items: order.items.map((item) => ({
        id: item.productId,
        variantId: item.variantId,
        variantName: item.variantName,
        name: item.productName,
        seller: item.product.business.name,
        sellerSlug: item.product.business.slug,
        image: item.product.images[0]?.url ?? null,
        price: Number(item.unitPrice),
        originalPrice: Number(item.unitPrice),
        quantity: item.quantity,
      })),
    };
  }

}
