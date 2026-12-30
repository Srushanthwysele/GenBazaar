import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BusinessStatus,
  Prisma,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { PUBLISHED_PRODUCT_FILTER } from './published-product-filter';
import {
  EliteAccessService,
  isLuxuryProductMetadata,
} from './elite-access.service';
import {
  CartItemDto,
  SyncCartDto,
  UpdateCartItemDto,
} from './dto/cart-item.dto';

const CART_INCLUDE = {
  items: {
    orderBy: { id: 'asc' },
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: 'asc' } },
          inventory: true,
          business: {
            include: {
              seller: {
                include: {
                  user: { select: { status: true } },
                },
              },
            },
          },
          category: { include: { parent: true } },
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

type CartRecord = Prisma.CartGetPayload<{ include: typeof CART_INCLUDE }>;
type PurchasableProduct = Prisma.ProductGetPayload<{
  include: { inventory: true };
}>;

function availableStock(product: {
  inventory: { quantity: number; reserved: number } | null;
}) {
  return Math.max(
    0,
    (product.inventory?.quantity ?? 0) - (product.inventory?.reserved ?? 0),
  );
}

function isProductActive(product: CartRecord['items'][number]['product']) {
  return (
    product.status === ProductStatus.APPROVED &&
    product.business.status === BusinessStatus.ACTIVE &&
    product.business.seller.verificationStatus ===
      VerificationStatus.APPROVED &&
    product.business.seller.user.status === UserStatus.ACTIVE &&
    product.category.active &&
    (product.category.parentId === null ||
      product.category.parent?.active === true)
  );
}

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eliteAccess: EliteAccessService,
  ) {}

  async getCart(userId: string) {
    const customerId = await this.getCustomerProfileId(this.prisma, userId);
    const canAccessElite = await this.eliteAccess.canAccess(userId);
    const cart = await this.prisma.cart.findUnique({
      where: { customerId },
      include: CART_INCLUDE,
    });
    return cart ? this.toResponse(cart, canAccessElite) : this.emptyResponse();
  }

  async addItem(userId: string, input: CartItemDto) {
    return this.prisma.$transaction(async (tx) => {
      const cart = await this.lockCart(tx, userId, true);
      if (!cart) {
        throw new ForbiddenException('A customer account is required.');
      }

      const product = await this.findPurchasableProduct(tx, input.productId);
      await this.eliteAccess.assertProductAccess(
        userId,
        product.sellerMetadata,
        tx,
      );
      const stock = availableStock(product);
      const existing = await tx.cartItem.findFirst({
        where: { cartId: cart.id, productId: input.productId, variantId: null },
        select: { id: true, quantity: true },
      });
      const quantity = (existing?.quantity ?? 0) + input.quantity;
      this.assertQuantityAvailable(quantity, stock);

      if (existing) {
        await tx.cartItem.update({
          where: { id: existing.id },
          data: { quantity },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            productId: input.productId,
            quantity: input.quantity,
          },
        });
      }

      await this.touchCart(tx, cart.id, cart.updatedAt);
      return this.getResponseInTransaction(tx, cart.id, userId);
    });
  }

  async synchronizeGuestCart(userId: string, input: SyncCartDto) {
    const requested = new Map<string, number>();
    for (const item of input.items) {
      requested.set(
        item.productId,
        (requested.get(item.productId) ?? 0) + item.quantity,
      );
    }

    if (requested.size === 0) {
      return this.getCart(userId);
    }

    return this.prisma.$transaction(async (tx) => {
      const cart = await this.lockCart(tx, userId, true);
      if (!cart) {
        throw new ForbiddenException('A customer account is required.');
      }

      const productIds = [...requested.keys()];
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, ...PUBLISHED_PRODUCT_FILTER },
        include: { inventory: true },
      });
      const productsById = new Map(
        products.map((product) => [product.id, product]),
      );
      const canAccessElite = await this.eliteAccess.canAccess(userId, tx);
      if (
        !canAccessElite &&
        products.some((product) =>
          isLuxuryProductMetadata(product.sellerMetadata),
        )
      ) {
        throw new ConflictException(
          'Active DailyMrt Elite access is required for a product in this cart.',
        );
      }
      const unavailableIds = productIds.filter((id) => !productsById.has(id));
      if (unavailableIds.length > 0) {
        throw new ConflictException({
          message:
            'Some guest cart products are no longer available. Review the cart and try again.',
          unavailableProductIds: unavailableIds,
        });
      }

      const existingItems = await tx.cartItem.findMany({
        where: {
          cartId: cart.id,
          productId: { in: productIds },
          variantId: null,
        },
        select: { id: true, productId: true, quantity: true },
      });
      const existingByProduct = new Map(
        existingItems.map((item) => [item.productId, item]),
      );

      for (const [productId, guestQuantity] of requested) {
        const product = productsById.get(productId);
        if (!product) {
          throw new ConflictException('A guest cart product is unavailable.');
        }
        const quantity =
          (existingByProduct.get(productId)?.quantity ?? 0) + guestQuantity;
        this.assertQuantityAvailable(quantity, availableStock(product));
      }

      for (const [productId, guestQuantity] of requested) {
        const existing = existingByProduct.get(productId);
        if (existing) {
          await tx.cartItem.update({
            where: { id: existing.id },
            data: { quantity: existing.quantity + guestQuantity },
          });
        } else {
          await tx.cartItem.create({
            data: { cartId: cart.id, productId, quantity: guestQuantity },
          });
        }
      }

      await this.touchCart(tx, cart.id, cart.updatedAt);
      return this.getResponseInTransaction(tx, cart.id, userId);
    });
  }

  async updateItem(userId: string, itemId: string, input: UpdateCartItemDto) {
    return this.prisma.$transaction(async (tx) => {
      const cart = await this.lockCart(tx, userId, false);
      if (!cart) {
        throw new NotFoundException('Cart item not found.');
      }
      this.assertCartVersion(cart.updatedAt, input.expectedCartUpdatedAt);

      const item = await tx.cartItem.findFirst({
        where: { id: itemId, cartId: cart.id },
        select: { id: true, productId: true },
      });
      if (!item) {
        throw new NotFoundException('Cart item not found.');
      }
      const product = await this.findPurchasableProduct(tx, item.productId);
      await this.eliteAccess.assertProductAccess(
        userId,
        product.sellerMetadata,
        tx,
      );
      this.assertQuantityAvailable(input.quantity, availableStock(product));

      await tx.cartItem.update({
        where: { id: item.id },
        data: { quantity: input.quantity },
      });
      await this.touchCart(tx, cart.id, cart.updatedAt);
      return this.getResponseInTransaction(tx, cart.id, userId);
    });
  }

  async removeItem(userId: string, itemId: string) {
    return this.prisma.$transaction(async (tx) => {
      const cart = await this.lockCart(tx, userId, false);
      if (!cart) {
        throw new NotFoundException('Cart item not found.');
      }
      const item = await tx.cartItem.findFirst({
        where: { id: itemId, cartId: cart.id },
        select: { id: true },
      });
      if (!item) {
        throw new NotFoundException('Cart item not found.');
      }
      await tx.cartItem.delete({ where: { id: item.id } });
      await this.touchCart(tx, cart.id, cart.updatedAt);
      return this.getResponseInTransaction(tx, cart.id, userId);
    });
  }

  async clearCart(userId: string, expectedCartUpdatedAt: string) {
    return this.prisma.$transaction(async (tx) => {
      const cart = await this.lockCart(tx, userId, false);
      if (!cart) {
        return this.emptyResponse();
      }
      this.assertCartVersion(cart.updatedAt, expectedCartUpdatedAt);
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await this.touchCart(tx, cart.id, cart.updatedAt);
      return this.getResponseInTransaction(tx, cart.id, userId);
    });
  }

  private async getCustomerProfileId(
    client: PrismaService | Prisma.TransactionClient,
    userId: string,
  ): Promise<string> {
    const profile = await client.customerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new ForbiddenException('A customer account is required.');
    }
    return profile.id;
  }

  private async lockCart(
    tx: Prisma.TransactionClient,
    userId: string,
    createIfMissing: boolean,
  ) {
    const customerId = await this.getCustomerProfileId(tx, userId);
    const cart = createIfMissing
      ? await tx.cart.upsert({
          where: { customerId },
          create: { customerId },
          update: {},
          select: { id: true },
        })
      : await tx.cart.findUnique({
          where: { customerId },
          select: { id: true },
        });
    if (!cart) return null;

    await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Cart" WHERE "id" = ${cart.id}::uuid FOR UPDATE
    `;
    return tx.cart.findUniqueOrThrow({
      where: { id: cart.id },
      select: { id: true, updatedAt: true },
    });
  }

  private async findPurchasableProduct(
    tx: Prisma.TransactionClient,
    productId: string,
  ): Promise<PurchasableProduct> {
    const product = await tx.product.findFirst({
      where: { id: productId, ...PUBLISHED_PRODUCT_FILTER },
      include: { inventory: true },
    });
    if (!product) {
      throw new NotFoundException('Product not found or unavailable.');
    }
    return product;
  }

  private assertQuantityAvailable(quantity: number, stock: number): void {
    if (stock <= 0) {
      throw new ConflictException('This product is out of stock.');
    }
    if (quantity > stock) {
      throw new ConflictException(
        `Only ${stock} units of this product are currently available.`,
      );
    }
  }

  private assertCartVersion(actual: Date, expected: string): void {
    if (new Date(expected).getTime() !== actual.getTime()) {
      throw new ConflictException(
        'Your cart changed on another device. Refresh it before changing quantities.',
      );
    }
  }

  private async touchCart(
    tx: Prisma.TransactionClient,
    cartId: string,
    currentUpdatedAt: Date,
  ) {
    await tx.cart.update({
      where: { id: cartId },
      data: {
        updatedAt: new Date(
          Math.max(Date.now(), currentUpdatedAt.getTime() + 1),
        ),
      },
    });
  }

  private async getResponseInTransaction(
    tx: Prisma.TransactionClient,
    cartId: string,
    userId: string,
  ) {
    const cart = await tx.cart.findUniqueOrThrow({
      where: { id: cartId },
      include: CART_INCLUDE,
    });
    const canAccessElite = await this.eliteAccess.canAccess(userId, tx);
    return this.toResponse(cart, canAccessElite);
  }

  private toResponse(cart: CartRecord, canAccessElite: boolean) {
    const accessibleItems = cart.items.filter(
      (item) =>
        canAccessElite || !isLuxuryProductMetadata(item.product.sellerMetadata),
    );
    const items = accessibleItems.map((item) => {
      const product = item.product;
      const stock = availableStock(product);
      const active = isProductActive(product);
      return {
        id: item.id,
        productId: product.id,
        name: product.name,
        description: product.description,
        price: Number(product.price),
        originalPrice: Number(product.price),
        images: product.images.map((image) => ({
          id: image.id,
          url: image.url,
          altText: image.altText,
          sortOrder: image.sortOrder,
        })),
        image: product.images[0]?.url ?? null,
        stock,
        inStock: active && stock > 0,
        availability: !active
          ? 'unavailable'
          : stock > 0
            ? 'in_stock'
            : 'out_of_stock',
        status: product.status,
        seller: product.business.name,
        sellerSlug: product.business.slug,
        category: product.category.name,
        categoryId: product.category.slug,
        quantity: item.quantity,
        canFulfill: active && stock >= item.quantity,
      };
    });
    const subtotal = cart.items.reduce(
      (sum, item) => sum.plus(item.product.price.mul(item.quantity)),
      new Prisma.Decimal(0),
    );
    const total = Number(subtotal.toDecimalPlaces(2).toString());
    return {
      updatedAt: cart.updatedAt,
      items,
      restrictedItemsHidden: cart.items.length - accessibleItems.length,
      subtotal: total,
      discount: 0,
      total,
    };
  }

  private emptyResponse() {
    return { updatedAt: null, items: [], subtotal: 0, discount: 0, total: 0 };
  }
}
