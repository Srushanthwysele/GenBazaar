import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  BusinessStatus,
  GroupPollStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
  ProductStatus,
  ShoppingGroupMemberRole,
  ShoppingGroupMemberStatus,
  ShoppingGroupStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { CheckoutService } from './checkout.service';
import {
  AddGroupCartItemDto,
  CreateGroupInvitationDto,
  CreateGroupPollDto,
  CreateShoppingGroupDto,
  GroupCheckoutDto,
  GroupCheckoutQuoteDto,
  GroupDiscountTierDto,
  JoinPublicShoppingGroupDto,
  JoinShoppingGroupDto,
  UpdateGroupCartItemDto,
  VoteOnGroupPollDto,
} from './dto/shopping-group.dto';

const PUBLISHED_PRODUCT_FILTER = {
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
} satisfies Prisma.ProductWhereInput;

const GROUP_CART_INCLUDE = {
  product: {
    include: {
      images: { orderBy: { sortOrder: 'asc' } },
      inventory: true,
      business: {
        include: {
          seller: { include: { user: { select: { status: true } } } },
        },
      },
      category: true,
    },
  },
  variant: { include: { inventory: true } },
  contributions: {
    where: { member: { status: ShoppingGroupMemberStatus.ACTIVE } },
    include: {
      member: {
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.GroupCartItemInclude;

type GroupCartRecord = Prisma.GroupCartItemGetPayload<{
  include: typeof GROUP_CART_INCLUDE;
}>;
type DbClient = PrismaService | Prisma.TransactionClient;

function invitationHash(code: string) {
  return createHash('sha256').update(code).digest('hex');
}

function availableStock(
  inventory: {
    quantity: number;
    reserved: number;
  } | null,
) {
  return Math.max(0, (inventory?.quantity ?? 0) - (inventory?.reserved ?? 0));
}

function availableProduct(product: GroupCartRecord['product']) {
  return (
    product.status === ProductStatus.APPROVED &&
    product.business.status === BusinessStatus.ACTIVE &&
    product.business.seller.verificationStatus ===
      VerificationStatus.APPROVED &&
    product.business.seller.user.status === UserStatus.ACTIVE &&
    product.category.active
  );
}

@Injectable()
export class ShoppingGroupsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly checkout: CheckoutService,
  ) {}

  async createGroup(userId: string, input: CreateShoppingGroupDto) {
    if (input.isPublic && !input.deliveryAreaCode) {
      throw new BadRequestException(
        'A delivery area code is required for a public circle.',
      );
    }
    const code = randomBytes(24).toString('base64url');
    let group: { id: string };
    try {
      group = await this.prisma.$transaction(async (tx) => {
        const created = await tx.shoppingGroup.create({
          data: {
            name: input.name.trim(),
            type: input.type,
            description: input.description?.trim() || null,
            isPublic: input.isPublic ?? false,
            deliveryAreaCode: input.deliveryAreaCode ?? null,
            deliveryAreaLabel: input.deliveryAreaLabel?.trim() || null,
            targetAmount: new Prisma.Decimal(input.targetAmount ?? 1000),
            ownerId: userId,
            members: {
              create: { userId, role: ShoppingGroupMemberRole.OWNER },
            },
          },
          select: { id: true },
        });
        await tx.groupInvitation.create({
          data: {
            groupId: created.id,
            createdById: userId,
            codeHash: invitationHash(code),
            expiresAt: this.expiryDate(7),
            maxUses: 20,
          },
        });
        return created;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'You already have a shopping circle with that name.',
        );
      }
      throw error;
    }
    return {
      ...(await this.getGroup(userId, group.id)),
      invitationCode: code,
    };
  }

  async getGroups(userId: string) {
    const groups = await this.prisma.shoppingGroup.findMany({
      where: {
        status: { not: ShoppingGroupStatus.ARCHIVED },
        members: {
          some: { userId, status: ShoppingGroupMemberStatus.ACTIVE },
        },
      },
      select: { id: true },
      orderBy: { updatedAt: 'desc' },
    });
    return Promise.all(groups.map(({ id }) => this.getGroup(userId, id)));
  }

  async getGroup(userId: string, groupId: string) {
    const group = await this.prisma.shoppingGroup.findUnique({
      where: { id: groupId },
      include: {
        owner: { select: { id: true, name: true } },
        members: {
          where: { status: ShoppingGroupMemberStatus.ACTIVE },
          include: { user: { select: { id: true, name: true } } },
          orderBy: { joinedAt: 'asc' },
        },
      },
    });
    if (!group) throw new NotFoundException('Shopping circle not found.');
    const isMember = group.members.some((member) => member.userId === userId);
    if (!isMember && !group.isPublic) {
      throw new NotFoundException('Shopping circle not found.');
    }
    const cart = await this.buildCartResponse(this.prisma, group.id, userId);
    return {
      id: group.id,
      name: group.name,
      type: group.type,
      description: group.description,
      isPublic: group.isPublic,
      status: group.status,
      targetAmount: Number(group.targetAmount),
      deliveryArea: group.deliveryAreaLabel,
      owner: group.owner.name,
      isOwner: group.ownerId === userId,
      isMember,
      members: isMember
        ? group.members.map((member) => ({
            id: member.id,
            name: member.user.name,
            role: member.role,
            joinedAt: member.joinedAt,
            isCurrentUser: member.userId === userId,
          }))
        : [],
      memberCount: group.members.length,
      cart: {
        subtotal: cart.subtotal,
        discount: cart.discount,
        discountPercent: cart.discountPercent,
        progress: cart.progress,
        itemCount: cart.items.length,
      },
      createdAt: group.createdAt,
      updatedAt: group.updatedAt,
    };
  }

  async discover(userId: string, areaCode: string) {
    const groups = await this.prisma.shoppingGroup.findMany({
      where: {
        isPublic: true,
        status: ShoppingGroupStatus.ACTIVE,
        deliveryAreaCode: areaCode,
        members: {
          none: { userId, status: ShoppingGroupMemberStatus.ACTIVE },
        },
      },
      select: { id: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return Promise.all(
      groups.map(async ({ id }) => {
        const group = await this.getGroup(userId, id);
        return {
          id: group.id,
          name: group.name,
          type: group.type,
          description: group.description,
          deliveryArea: group.deliveryArea,
          memberCount: group.memberCount,
          progress: group.cart.progress,
          subtotal: group.cart.subtotal,
          discountPercent: group.cart.discountPercent,
          createdAt: group.createdAt,
        };
      }),
    );
  }

  async joinWithInvitation(userId: string, input: JoinShoppingGroupDto) {
    const result = await this.prisma.$transaction(async (tx) => {
      const invitation = await tx.groupInvitation.findUnique({
        where: { codeHash: invitationHash(input.invitationCode) },
        include: { group: { select: { id: true, status: true } } },
      });
      if (
        !invitation ||
        invitation.revokedAt ||
        invitation.expiresAt <= new Date() ||
        invitation.useCount >= invitation.maxUses ||
        invitation.group.status !== ShoppingGroupStatus.ACTIVE
      ) {
        throw new NotFoundException(
          'This invitation is invalid or has expired.',
        );
      }
      const member = await tx.shoppingGroupMember.findUnique({
        where: { groupId_userId: { groupId: invitation.groupId, userId } },
      });
      if (member?.status === ShoppingGroupMemberStatus.ACTIVE) {
        throw new ConflictException('You are already in this shopping circle.');
      }
      const used = await tx.groupInvitation.updateMany({
        where: {
          id: invitation.id,
          revokedAt: null,
          expiresAt: { gt: new Date() },
          useCount: { lt: invitation.maxUses },
        },
        data: { useCount: { increment: 1 } },
      });
      if (used.count !== 1) {
        throw new ConflictException('This invitation is no longer available.');
      }
      await this.addMembership(tx, userId, invitation.groupId);
      return invitation.groupId;
    });
    return this.getGroup(userId, result);
  }

  async joinPublic(
    userId: string,
    groupId: string,
    input: JoinPublicShoppingGroupDto,
  ) {
    await this.prisma.$transaction(async (tx) => {
      const group = await tx.shoppingGroup.findUnique({
        where: { id: groupId },
        select: {
          id: true,
          isPublic: true,
          status: true,
          deliveryAreaCode: true,
        },
      });
      if (
        !group ||
        !group.isPublic ||
        group.status !== ShoppingGroupStatus.ACTIVE ||
        group.deliveryAreaCode !== input.areaCode
      ) {
        throw new NotFoundException('Shopping circle not found in this area.');
      }
      await this.addMembership(tx, userId, group.id);
    });
    return this.getGroup(userId, groupId);
  }

  async createInvitation(
    userId: string,
    groupId: string,
    input: CreateGroupInvitationDto,
  ) {
    await this.requireOwner(this.prisma, userId, groupId);
    const code = randomBytes(24).toString('base64url');
    const invitation = await this.prisma.groupInvitation.create({
      data: {
        groupId,
        createdById: userId,
        codeHash: invitationHash(code),
        expiresAt: this.expiryDate(input.expiresInDays ?? 7),
        maxUses: input.maxUses ?? 20,
      },
      select: { expiresAt: true, maxUses: true },
    });
    return {
      code,
      expiresAt: invitation.expiresAt,
      maxUses: invitation.maxUses,
    };
  }

  async leaveGroup(userId: string, groupId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockActiveGroup(tx, groupId);
      const member = await tx.shoppingGroupMember.findFirst({
        where: {
          groupId,
          userId,
          status: ShoppingGroupMemberStatus.ACTIVE,
        },
      });
      if (!member) throw new NotFoundException('Circle membership not found.');
      if (member.role === ShoppingGroupMemberRole.OWNER) {
        throw new ConflictException(
          'The circle owner must archive the circle before leaving.',
        );
      }
      const items = await tx.groupCartItem.findMany({
        where: { groupId, contributions: { some: { memberId: member.id } } },
        select: { id: true },
      });
      await tx.groupCartContribution.deleteMany({
        where: { memberId: member.id },
      });
      await tx.groupCartItem.deleteMany({
        where: {
          id: { in: items.map((item) => item.id) },
          contributions: { none: {} },
        },
      });
      await tx.shoppingGroupMember.update({
        where: { id: member.id },
        data: { status: ShoppingGroupMemberStatus.LEFT, leftAt: new Date() },
      });
      return { success: true };
    });
  }

  async removeMember(userId: string, groupId: string, targetUserId: string) {
    return this.prisma.$transaction(async (tx) => {
      await this.requireOwner(tx, userId, groupId);
      if (userId === targetUserId) {
        throw new BadRequestException(
          'The circle owner cannot remove themself.',
        );
      }
      const member = await tx.shoppingGroupMember.findFirst({
        where: {
          groupId,
          userId: targetUserId,
          status: ShoppingGroupMemberStatus.ACTIVE,
        },
      });
      if (!member) throw new NotFoundException('Circle member not found.');
      await tx.groupCartContribution.deleteMany({
        where: { memberId: member.id },
      });
      await tx.groupCartItem.deleteMany({
        where: { groupId, contributions: { none: {} } },
      });
      await tx.shoppingGroupMember.update({
        where: { id: member.id },
        data: { status: ShoppingGroupMemberStatus.LEFT, leftAt: new Date() },
      });
      return { success: true };
    });
  }

  async archiveGroup(userId: string, groupId: string) {
    await this.requireOwner(this.prisma, userId, groupId);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.shoppingGroup.update({
        where: { id: groupId },
        data: { status: ShoppingGroupStatus.ARCHIVED },
      }),
      this.prisma.groupInvitation.updateMany({
        where: { groupId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
    return { success: true };
  }

  async getCart(userId: string, groupId: string) {
    await this.requireMember(this.prisma, userId, groupId);
    return this.buildCartResponse(this.prisma, groupId, userId);
  }

  async addCartItem(
    userId: string,
    groupId: string,
    input: AddGroupCartItemDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const member = await this.lockActiveGroup(tx, groupId, userId);
      const product = await tx.product.findFirst({
        where: { id: input.productId, ...PUBLISHED_PRODUCT_FILTER },
        include: {
          inventory: true,
          variants: { include: { inventory: true } },
        },
      });
      if (!product) {
        throw new NotFoundException('Product not found or unavailable.');
      }
      const variant = input.variantId
        ? product.variants.find((item) => item.id === input.variantId)
        : null;
      if (input.variantId && !variant) {
        throw new NotFoundException('Product option not found or unavailable.');
      }
      if (!input.variantId && product.variants.length > 0) {
        throw new UnprocessableEntityException(
          `Choose an available option for ${product.name}.`,
        );
      }
      const stock = availableStock(variant?.inventory ?? product.inventory);
      const item = await tx.groupCartItem.findFirst({
        where: {
          groupId,
          productId: product.id,
          variantId: input.variantId ?? null,
        },
        include: {
          contributions: { select: { memberId: true, quantity: true } },
        },
      });
      const contribution = item?.contributions.find(
        (row) => row.memberId === member.id,
      );
      const totalQuantity =
        (item?.contributions.reduce((sum, row) => sum + row.quantity, 0) ?? 0) +
        input.quantity;
      this.assertAvailableQuantity(totalQuantity, stock, product.name);
      const cartItem =
        item ??
        (await tx.groupCartItem.create({
          data: {
            groupId,
            productId: product.id,
            variantId: input.variantId ?? null,
          },
        }));
      await tx.groupCartContribution.upsert({
        where: {
          cartItemId_memberId: {
            cartItemId: cartItem.id,
            memberId: member.id,
          },
        },
        create: {
          cartItemId: cartItem.id,
          memberId: member.id,
          quantity: input.quantity,
        },
        update: { quantity: (contribution?.quantity ?? 0) + input.quantity },
      });
      return this.buildCartResponse(tx, groupId, userId);
    });
  }

  async updateCartItem(
    userId: string,
    groupId: string,
    itemId: string,
    input: UpdateGroupCartItemDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const member = await this.lockActiveGroup(tx, groupId, userId);
      const item = await tx.groupCartItem.findFirst({
        where: { id: itemId, groupId },
        include: {
          product: {
            include: {
              inventory: true,
              variants: { include: { inventory: true } },
            },
          },
          variant: { include: { inventory: true } },
          contributions: true,
        },
      });
      const contribution = item?.contributions.find(
        (row) => row.memberId === member.id,
      );
      if (!item || !contribution) {
        throw new NotFoundException(
          'Your circle cart contribution was not found.',
        );
      }
      const stock = availableStock(
        item.variant?.inventory ??
          item.product.variants.find((variant) => variant.id === item.variantId)
            ?.inventory ??
          item.product.inventory,
      );
      const otherQuantity = item.contributions
        .filter((row) => row.memberId !== member.id)
        .reduce((sum, row) => sum + row.quantity, 0);
      this.assertAvailableQuantity(
        otherQuantity + input.quantity,
        stock,
        item.product.name,
      );
      await tx.groupCartContribution.update({
        where: { id: contribution.id },
        data: { quantity: input.quantity },
      });
      return this.buildCartResponse(tx, groupId, userId);
    });
  }

  async removeCartItem(userId: string, groupId: string, itemId: string) {
    return this.prisma.$transaction(async (tx) => {
      const member = await this.lockActiveGroup(tx, groupId, userId);
      const contribution = await tx.groupCartContribution.findFirst({
        where: { cartItemId: itemId, memberId: member.id },
        select: { id: true },
      });
      if (!contribution) {
        throw new NotFoundException(
          'Your circle cart contribution was not found.',
        );
      }
      await tx.groupCartContribution.delete({ where: { id: contribution.id } });
      await tx.groupCartItem.deleteMany({
        where: { id: itemId, groupId, contributions: { none: {} } },
      });
      return this.buildCartResponse(tx, groupId, userId);
    });
  }

  async getPolls(userId: string, groupId: string) {
    await this.requireMember(this.prisma, userId, groupId);
    const polls = await this.prisma.groupPoll.findMany({
      where: { groupId },
      include: {
        creator: { select: { name: true } },
        options: {
          include: { _count: { select: { votes: true } } },
          orderBy: { id: 'asc' },
        },
        votes: {
          where: { userId },
          select: { optionId: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return polls.map((poll) => ({
      id: poll.id,
      question: poll.question,
      status: poll.status,
      creator: poll.creator.name,
      isCreator: poll.creatorId === userId,
      createdAt: poll.createdAt,
      closedAt: poll.closedAt,
      myVote: poll.votes[0]?.optionId ?? null,
      options: poll.options.map((option) => ({
        id: option.id,
        label: option.label,
        votes: option._count.votes,
      })),
    }));
  }

  async createPoll(userId: string, groupId: string, input: CreateGroupPollDto) {
    const labels = input.options.map((option) => option.trim());
    if (
      labels.some((label) => !label) ||
      new Set(labels.map((label) => label.toLocaleLowerCase())).size !==
        labels.length
    ) {
      throw new BadRequestException(
        'Poll options must be non-empty and distinct.',
      );
    }
    await this.requireMember(this.prisma, userId, groupId);
    const poll = await this.prisma.groupPoll.create({
      data: {
        groupId,
        creatorId: userId,
        question: input.question.trim(),
        options: { create: labels.map((label) => ({ label })) },
      },
      select: { id: true },
    });
    return (await this.getPolls(userId, groupId)).find(
      (item) => item.id === poll.id,
    );
  }

  async vote(
    userId: string,
    groupId: string,
    pollId: string,
    input: VoteOnGroupPollDto,
  ) {
    try {
      await this.prisma.$transaction(async (tx) => {
        await this.lockActiveGroup(tx, groupId, userId);
        await tx.$queryRaw<{ id: string }[]>`
          SELECT "id" FROM "GroupPoll" WHERE "id" = ${pollId}::uuid FOR UPDATE
        `;
        const poll = await tx.groupPoll.findFirst({
          where: { id: pollId, groupId, status: GroupPollStatus.OPEN },
          select: { id: true },
        });
        if (!poll) {
          throw new ConflictException('This poll is closed or unavailable.');
        }
        const option = await tx.groupPollOption.findFirst({
          where: { id: input.optionId, pollId },
          select: { id: true },
        });
        if (!option) throw new NotFoundException('Poll option not found.');
        await tx.groupPollVote.create({
          data: { pollId, optionId: option.id, userId },
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('You have already voted in this poll.');
      }
      throw error;
    }
    return this.getPolls(userId, groupId);
  }

  async closePoll(userId: string, groupId: string, pollId: string) {
    await this.requireMember(this.prisma, userId, groupId);
    const result = await this.prisma.groupPoll.updateMany({
      where: {
        id: pollId,
        groupId,
        creatorId: userId,
        status: GroupPollStatus.OPEN,
      },
      data: { status: GroupPollStatus.CLOSED, closedAt: new Date() },
    });
    if (result.count !== 1) {
      const poll = await this.prisma.groupPoll.findFirst({
        where: { id: pollId, groupId },
        select: { creatorId: true, status: true },
      });
      if (!poll) throw new NotFoundException('Poll not found.');
      if (poll.creatorId !== userId) {
        throw new ForbiddenException('Only the poll creator can close voting.');
      }
      throw new ConflictException('This poll is already closed.');
    }
    return this.getPolls(userId, groupId);
  }

  async recommendations(userId: string, groupId: string) {
    await this.requireMember(this.prisma, userId, groupId);
    const [members, inCart] = await Promise.all([
      this.prisma.shoppingGroupMember.findMany({
        where: { groupId, status: ShoppingGroupMemberStatus.ACTIVE },
        select: { userId: true },
      }),
      this.prisma.groupCartItem.findMany({
        where: { groupId },
        select: { productId: true },
      }),
    ]);
    const memberIds = members.map((row) => row.userId);
    const currentProductIds = inCart.map((row) => row.productId);
    const previousOrders = await this.prisma.orderItem.findMany({
      where: {
        productId: {
          notIn: currentProductIds.length
            ? currentProductIds
            : ['00000000-0000-0000-0000-000000000000'],
        },
        order: {
          is: {
            customer: { is: { userId: { in: memberIds } } },
            status: OrderStatus.DELIVERED,
            paymentStatus: PaymentStatus.PAID,
          },
        },
        product: { is: PUBLISHED_PRODUCT_FILTER },
      },
      select: { productId: true },
      take: 1000,
    });
    const frequency = new Map<string, number>();
    for (const item of previousOrders) {
      frequency.set(item.productId, (frequency.get(item.productId) ?? 0) + 1);
    }
    const productIds = [...frequency.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([id]) => id);
    if (!productIds.length) {
      return {
        items: [],
        message:
          'Recommendations will appear after circle members have completed orders.',
      };
    }
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, ...PUBLISHED_PRODUCT_FILTER },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        inventory: true,
        variants: { include: { inventory: true } },
      },
    });
    const cart = await this.buildCartResponse(this.prisma, groupId, userId);
    return {
      items: products
        .filter((product) => availableStock(product.inventory) > 0)
        .sort((a, b) => productIds.indexOf(a.id) - productIds.indexOf(b.id))
        .map((product) => ({
          id: product.id,
          name: product.name,
          price: Number(product.price),
          image: product.images[0]?.url ?? null,
          stock: availableStock(product.inventory),
          variants: product.variants.map((variant) => ({
            id: variant.id,
            name: variant.name,
            price: Number(variant.price ?? product.price),
            stock: availableStock(variant.inventory),
          })),
          previousCirclePurchases: frequency.get(product.id) ?? 0,
          helpsReachNextDiscount:
            cart.progress.amountToNext > 0 &&
            Number(product.price) <= cart.progress.amountToNext,
        })),
      memberCount: members.length,
    };
  }

  async checkoutGroup(
    userId: string,
    groupId: string,
    input: GroupCheckoutDto,
  ) {
    await this.requireMember(this.prisma, userId, groupId);
    return this.checkout.createGroupOrder(userId, groupId, input);
  }

  async quoteGroupCheckout(
    userId: string,
    groupId: string,
    input: GroupCheckoutQuoteDto,
  ) {
    await this.requireMember(this.prisma, userId, groupId);
    return this.checkout.quoteGroup(userId, groupId, input.addressId);
  }

  async getOrders(userId: string, groupId?: string) {
    const memberships = await this.prisma.shoppingGroupMember.findMany({
      where: {
        userId,
        status: ShoppingGroupMemberStatus.ACTIVE,
        ...(groupId ? { groupId } : {}),
      },
      select: { groupId: true },
    });
    const groupIds = memberships.map((membership) => membership.groupId);
    if (!groupIds.length) return [];
    const orders = await this.prisma.groupOrder.findMany({
      where: { groupId: { in: groupIds } },
      include: {
        group: { select: { id: true, name: true } },
        order: {
          include: {
            items: true,
            payments: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        },
        items: {
          include: {
            contributions: {
              include: { user: { select: { id: true, name: true } } },
            },
          },
        },
        payments: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((groupOrder) => ({
      id: groupOrder.id,
      orderId: groupOrder.order.id,
      orderNumber: groupOrder.order.orderNumber,
      groupId: groupOrder.group.id,
      groupName: groupOrder.group.name,
      status: groupOrder.order.status,
      paymentStatus: groupOrder.order.paymentStatus,
      paymentMethod: groupOrder.payments[0]?.provider ?? null,
      discount: Number(groupOrder.discount),
      subtotal: Number(groupOrder.order.subtotal),
      deliveryFee: Number(groupOrder.order.deliveryFee),
      total: Number(groupOrder.order.total),
      placedAt: groupOrder.createdAt,
      items: groupOrder.items.map((item) => ({
        productName: item.productName,
        variantName: item.variantName,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        lineTotal: Number(item.lineTotal),
        contributions: item.contributions.map((contribution) => ({
          name: contribution.user.name,
          quantity: contribution.quantity,
        })),
      })),
    }));
  }

  async getSavings(userId: string) {
    const memberships = await this.prisma.shoppingGroupMember.findMany({
      where: { userId, status: ShoppingGroupMemberStatus.ACTIVE },
      select: { groupId: true },
    });
    const groupIds = memberships.map((membership) => membership.groupId);
    const [activeGroups, groupOrders] = await Promise.all([
      this.prisma.shoppingGroup.count({
        where: {
          id: { in: groupIds },
          status: ShoppingGroupStatus.ACTIVE,
        },
      }),
      this.prisma.groupOrder.findMany({
        where: {
          groupId: { in: groupIds },
          order: {
            is: {
              status: OrderStatus.DELIVERED,
              paymentStatus: PaymentStatus.PAID,
            },
          },
        },
        include: {
          order: {
            select: { orderNumber: true, subtotal: true, total: true },
          },
          group: { select: { id: true, name: true } },
          items: {
            include: {
              contributions: {
                include: { user: { select: { id: true, name: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const memberTotals = new Map<
      string,
      { userId: string; name: string; purchases: number; savings: number }
    >();
    let totalPurchases = 0;
    let totalDiscounts = 0;
    for (const groupOrder of groupOrders) {
      const subtotal = Number(groupOrder.order.subtotal);
      const discount = Number(groupOrder.discount);
      totalPurchases += Number(groupOrder.order.total);
      totalDiscounts += discount;
      for (const item of groupOrder.items) {
        for (const contribution of item.contributions) {
          const row = memberTotals.get(contribution.user.id) ?? {
            userId: contribution.user.id,
            name: contribution.user.name,
            purchases: 0,
            savings: 0,
          };
          const lineValue = Number(item.unitPrice) * contribution.quantity;
          row.purchases += lineValue;
          row.savings += subtotal ? (discount * lineValue) / subtotal : 0;
          memberTotals.set(contribution.user.id, row);
        }
      }
    }
    return {
      totalPurchases: Number(totalPurchases.toFixed(2)),
      totalDiscounts: Number(totalDiscounts.toFixed(2)),
      successfulOrders: groupOrders.length,
      activeCircles: activeGroups,
      members: [...memberTotals.values()].map((member) => ({
        ...member,
        purchases: Number(member.purchases.toFixed(2)),
        savings: Number(member.savings.toFixed(2)),
      })),
      history: groupOrders.map((groupOrder) => ({
        id: groupOrder.id,
        groupId: groupOrder.group.id,
        groupName: groupOrder.group.name,
        orderId: groupOrder.orderId,
        orderNumber: groupOrder.order.orderNumber,
        placedAt: groupOrder.createdAt,
        total: Number(groupOrder.order.total),
        discount: Number(groupOrder.discount),
      })),
    };
  }

  async getDiscountTiers(user: { role: string; adminRole?: string }) {
    this.assertDiscountAdmin(user);
    const tiers = await this.prisma.groupDiscountTier.findMany({
      orderBy: { minimumAmount: 'asc' },
    });
    return tiers.map((tier) => ({
      id: tier.id,
      minimumAmount: Number(tier.minimumAmount),
      discountPercent: Number(tier.discountPercent),
      active: tier.active,
    }));
  }

  async createDiscountTier(
    user: { role: string; adminRole?: string },
    input: GroupDiscountTierDto,
  ) {
    this.assertDiscountAdmin(user);
    try {
      return await this.prisma.groupDiscountTier.create({
        data: {
          minimumAmount: new Prisma.Decimal(input.minimumAmount),
          discountPercent: new Prisma.Decimal(input.discountPercent),
          active: input.active ?? true,
        },
      });
    } catch (error) {
      this.rethrowUniqueConflict(
        error,
        'A discount tier already uses that target.',
      );
      throw error;
    }
  }

  async updateDiscountTier(
    user: { role: string; adminRole?: string },
    tierId: string,
    input: GroupDiscountTierDto,
  ) {
    this.assertDiscountAdmin(user);
    try {
      return await this.prisma.groupDiscountTier.update({
        where: { id: tierId },
        data: {
          minimumAmount: new Prisma.Decimal(input.minimumAmount),
          discountPercent: new Prisma.Decimal(input.discountPercent),
          ...(input.active === undefined ? {} : { active: input.active }),
        },
      });
    } catch (error) {
      this.rethrowUniqueConflict(
        error,
        'A discount tier already uses that target.',
      );
      throw error;
    }
  }

  async disableDiscountTier(
    user: { role: string; adminRole?: string },
    tierId: string,
  ) {
    this.assertDiscountAdmin(user);
    const result = await this.prisma.groupDiscountTier.updateMany({
      where: { id: tierId, active: true },
      data: { active: false },
    });
    if (!result.count) throw new NotFoundException('Discount tier not found.');
    return { success: true };
  }

  private async buildCartResponse(
    client: DbClient,
    groupId: string,
    userId: string,
  ) {
    const [items, tiers, group] = await Promise.all([
      client.groupCartItem.findMany({
        where: { groupId },
        include: GROUP_CART_INCLUDE,
        orderBy: { createdAt: 'asc' },
      }),
      client.groupDiscountTier.findMany({
        where: { active: true },
        orderBy: { minimumAmount: 'asc' },
      }),
      client.shoppingGroup.findUnique({
        where: { id: groupId },
        select: { targetAmount: true, updatedAt: true },
      }),
    ]);
    let subtotal = new Prisma.Decimal(0);
    const cartItems = items.map((item) => {
      const combinedQuantity = item.contributions.reduce(
        (total, contribution) => total + contribution.quantity,
        0,
      );
      const price = item.variant?.price ?? item.product.price;
      const lineTotal = price.mul(combinedQuantity);
      subtotal = subtotal.plus(lineTotal);
      const inventory = item.variant?.inventory ?? item.product.inventory;
      const stock = availableStock(inventory);
      const isAvailable =
        availableProduct(item.product) && stock >= combinedQuantity;
      return {
        id: item.id,
        productId: item.product.id,
        variantId: item.variantId,
        name: item.product.name,
        variantName: item.variant?.name ?? null,
        image: item.product.images[0]?.url ?? null,
        price: Number(price),
        stock,
        inStock: isAvailable,
        combinedQuantity,
        lineTotal: Number(lineTotal.toDecimalPlaces(2)),
        contributions: item.contributions.map((contribution) => ({
          memberId: contribution.memberId,
          name: contribution.member.user.name,
          quantity: contribution.quantity,
          isMine: contribution.member.user.id === userId,
        })),
      };
    });
    const currentTier = [...tiers]
      .reverse()
      .find((tier) => subtotal.gte(tier.minimumAmount));
    const nextTier = tiers.find((tier) => subtotal.lt(tier.minimumAmount));
    const target = nextTier?.minimumAmount ?? null;
    const remaining = target
      ? Prisma.Decimal.max(0, target.minus(subtotal))
      : new Prisma.Decimal(0);
    const progress = target
      ? Math.min(100, (Number(subtotal) / Number(target)) * 100)
      : 100;
    const discountPercent = currentTier
      ? Number(currentTier.discountPercent)
      : 0;
    const discount = subtotal.mul(discountPercent).div(100).toDecimalPlaces(2);
    return {
      updatedAt: group?.updatedAt ?? null,
      items: cartItems,
      subtotal: Number(subtotal.toDecimalPlaces(2)),
      discount: Number(discount),
      discountPercent,
      total: Number(subtotal.minus(discount).toDecimalPlaces(2)),
      progress: {
        hasTiers: tiers.length > 0,
        target: target ? Number(target) : null,
        nextDiscountPercent: nextTier ? Number(nextTier.discountPercent) : null,
        amountToNext: Number(remaining.toDecimalPlaces(2)),
        percent: progress,
        groupTarget: group ? Number(group.targetAmount) : null,
        groupTargetPercent: group
          ? Math.min(100, (Number(subtotal) / Number(group.targetAmount)) * 100)
          : 0,
        tiers: tiers.map((tier) => ({
          amount: Number(tier.minimumAmount),
          discountPercent: Number(tier.discountPercent),
        })),
      },
    };
  }

  private async requireMember(
    client: DbClient,
    userId: string,
    groupId: string,
  ) {
    const member = await client.shoppingGroupMember.findFirst({
      where: {
        groupId,
        userId,
        status: ShoppingGroupMemberStatus.ACTIVE,
        group: { status: { not: ShoppingGroupStatus.ARCHIVED } },
      },
      select: { id: true, role: true },
    });
    if (!member) {
      throw new ForbiddenException('Active circle membership is required.');
    }
    return member;
  }

  private async requireOwner(
    client: DbClient,
    userId: string,
    groupId: string,
  ) {
    const member = await this.requireMember(client, userId, groupId);
    if (member.role !== ShoppingGroupMemberRole.OWNER) {
      throw new ForbiddenException('Only the circle owner can do this.');
    }
    return member;
  }

  private async lockActiveGroup(
    tx: Prisma.TransactionClient,
    groupId: string,
    userId?: string,
  ) {
    await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "ShoppingGroup" WHERE "id" = ${groupId}::uuid FOR UPDATE
    `;
    const group = await tx.shoppingGroup.findFirst({
      where: { id: groupId, status: ShoppingGroupStatus.ACTIVE },
      select: { id: true },
    });
    if (!group)
      throw new NotFoundException('Active shopping circle not found.');
    if (!userId) return group;
    return this.requireMember(tx, userId, groupId);
  }

  private async addMembership(
    tx: Prisma.TransactionClient,
    userId: string,
    groupId: string,
  ) {
    const existing = await tx.shoppingGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (existing?.status === ShoppingGroupMemberStatus.ACTIVE) {
      throw new ConflictException('You are already in this shopping circle.');
    }
    try {
      if (existing) {
        await tx.shoppingGroupMember.update({
          where: { id: existing.id },
          data: { status: ShoppingGroupMemberStatus.ACTIVE, leftAt: null },
        });
      } else {
        await tx.shoppingGroupMember.create({ data: { groupId, userId } });
      }
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('You are already in this shopping circle.');
      }
      throw error;
    }
  }

  private assertAvailableQuantity(
    quantity: number,
    stock: number,
    productName: string,
  ) {
    if (stock <= 0) {
      throw new ConflictException(`${productName} is out of stock.`);
    }
    if (quantity > stock) {
      throw new ConflictException(
        `Only ${stock} units of ${productName} are available.`,
      );
    }
  }

  private expiryDate(days: number) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);
    return expiresAt;
  }

  private assertDiscountAdmin(user: { role: string; adminRole?: string }) {
    if (
      user.role !== 'admin' ||
      !['super_admin', 'operations_admin'].includes(user.adminRole ?? '')
    ) {
      throw new ForbiddenException(
        'Super Admin or Operations Admin access is required.',
      );
    }
  }

  private rethrowUniqueConflict(error: unknown, message: string) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(message);
    }
  }
}
