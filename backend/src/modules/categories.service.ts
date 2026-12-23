import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthUser } from './auth/auth-user.interface';
import {
  CreateCategoryDto,
  ReorderCategoriesDto,
  UpdateCategoryDto,
} from './dto/category.dto';
import { PrismaService } from '../database/prisma.service';

function categorySlug(value: string): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/&/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!slug || slug.length > 120) {
    throw new BadRequestException('Enter a category name or a valid slug.');
  }
  return slug;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return this.prisma.category.findMany({
      include: { parent: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ parentId: 'asc' }, { displayOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async create(input: CreateCategoryDto, actor: AuthUser) {
    const name = input.name.trim();
    const slug = categorySlug(input.slug?.trim() || name);
    if (!name) throw new BadRequestException('Category name is required.');

    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.assertNoDuplicate(tx, name, slug);
        const parentId = input.parentId ?? null;
        await this.assertValidParent(tx, parentId, input.active ?? true);
        const displayOrder =
          input.displayOrder ?? (await this.nextDisplayOrder(tx, parentId));
        const category = await tx.category.create({
          data: {
            name,
            slug,
            description: input.description?.trim() || null,
            imageUrl: input.imageUrl?.trim() || null,
            parentId,
            displayOrder,
            active: input.active ?? true,
          },
          include: { parent: { select: { id: true, name: true, slug: true } } },
        });
        await this.audit(tx, actor.id, 'Category created', category.id, {
          name,
          slug,
          parentId,
        });
        return category;
      });
    } catch (error) {
      this.throwForUniqueConstraint(error);
    }
  }

  async update(id: string, input: UpdateCategoryDto, actor: AuthUser) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const current = await tx.category.findUnique({ where: { id } });
        if (!current) throw new NotFoundException('Category was not found.');

        const name =
          input.name === undefined ? current.name : input.name.trim();
        if (!name) throw new BadRequestException('Category name is required.');
        const slug =
          input.slug !== undefined
            ? categorySlug(input.slug.trim())
            : input.name !== undefined
              ? categorySlug(name)
              : current.slug;
        await this.assertNoDuplicate(tx, name, slug, id);

        const parentId =
          input.parentId === undefined ? current.parentId : input.parentId;
        const active = input.active ?? current.active;
        await this.assertValidParent(tx, parentId, active, id);
        if (
          current.parentId === null &&
          parentId !== null &&
          (await tx.category.count({ where: { parentId: id } })) > 0
        ) {
          throw new BadRequestException(
            'A main category with subcategories cannot be moved under another category.',
          );
        }
        if (current.active && !active) {
          const activeChildren = await tx.category.count({
            where: { parentId: id, active: true },
          });
          if (activeChildren) {
            throw new ConflictException(
              'Deactivate this category’s active subcategories first.',
            );
          }
        }

        const parentChanged = parentId !== current.parentId;
        const displayOrder =
          input.displayOrder ??
          (parentChanged
            ? await this.nextDisplayOrder(tx, parentId)
            : current.displayOrder);
        const category = await tx.category.update({
          where: { id },
          data: {
            name,
            slug,
            ...(input.description !== undefined
              ? { description: input.description?.trim() || null }
              : {}),
            ...(input.imageUrl !== undefined
              ? { imageUrl: input.imageUrl?.trim() || null }
              : {}),
            parentId,
            active,
            displayOrder,
          },
          include: { parent: { select: { id: true, name: true, slug: true } } },
        });
        await this.audit(tx, actor.id, 'Category updated', id, {
          name,
          slug,
          parentId,
          active,
        });
        return category;
      });
    } catch (error) {
      this.throwForUniqueConstraint(error);
    }
  }

  async updateStatus(id: string, active: boolean, actor: AuthUser) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const category = await tx.category.findUnique({ where: { id } });
        if (!category) throw new NotFoundException('Category was not found.');
        if (category.active === active) return category;

        if (active) {
          await this.assertValidParent(tx, category.parentId, true, id);
        } else {
          const activeChildren = await tx.category.count({
            where: { parentId: id, active: true },
          });
          if (activeChildren) {
            throw new ConflictException(
              'Deactivate this category’s active subcategories first.',
            );
          }
        }

        const updated = await tx.category.update({
          where: { id },
          data: { active },
          include: { parent: { select: { id: true, name: true, slug: true } } },
        });
        await this.audit(
          tx,
          actor.id,
          `Category ${active ? 'activated' : 'deactivated'}`,
          id,
          { active },
        );
        return updated;
      });
    } catch (error) {
      this.throwForUniqueConstraint(error);
    }
  }

  async reorder(input: ReorderCategoriesDto, actor: AuthUser) {
    const parentId = input.parentId ?? null;
    if (new Set(input.categoryIds).size !== input.categoryIds.length) {
      throw new BadRequestException(
        'A category can only appear once in an order.',
      );
    }

    if (parentId) {
      await this.assertValidParent(this.prisma, parentId, false);
    }

    return this.prisma.$transaction(async (tx) => {
      const siblings = await tx.category.findMany({
        where: { parentId },
        select: { id: true },
      });
      const siblingIds = new Set(siblings.map(({ id }) => id));
      if (
        siblings.length !== input.categoryIds.length ||
        input.categoryIds.some((id) => !siblingIds.has(id))
      ) {
        throw new BadRequestException(
          'Reorder must include every category in the same parent group.',
        );
      }

      await Promise.all(
        input.categoryIds.map((id, displayOrder) =>
          tx.category.update({ where: { id }, data: { displayOrder } }),
        ),
      );
      await this.audit(
        tx,
        actor.id,
        'Categories reordered',
        parentId ?? 'root',
        {
          parentId,
          categoryIds: input.categoryIds,
        },
      );
      return tx.category.findMany({
        where: { parentId },
        include: { parent: { select: { id: true, name: true, slug: true } } },
        orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      });
    });
  }

  private async assertNoDuplicate(
    tx: Prisma.TransactionClient,
    name: string,
    slug: string,
    exceptId?: string,
  ): Promise<void> {
    const duplicate = await tx.category.findFirst({
      where: {
        ...(exceptId ? { id: { not: exceptId } } : {}),
        OR: [
          { name: { equals: name, mode: 'insensitive' } },
          { slug: { equals: slug, mode: 'insensitive' } },
        ],
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException(
        'A category with this name or slug already exists.',
      );
    }
  }

  private async assertValidParent(
    tx: Prisma.TransactionClient | PrismaService,
    parentId: string | null,
    active: boolean,
    categoryId?: string,
  ): Promise<void> {
    if (!parentId) return;
    if (parentId === categoryId) {
      throw new BadRequestException('A category cannot be its own parent.');
    }
    const parent = await tx.category.findUnique({
      where: { id: parentId },
      select: { id: true, parentId: true, active: true },
    });
    if (!parent)
      throw new BadRequestException('Choose an existing parent category.');
    if (parent.parentId) {
      throw new BadRequestException(
        'Subcategories can only be linked to a main category.',
      );
    }
    if (active && !parent.active) {
      throw new BadRequestException(
        'An active subcategory must belong to an active main category.',
      );
    }
  }

  private async nextDisplayOrder(
    tx: Prisma.TransactionClient,
    parentId: string | null,
  ): Promise<number> {
    const result = await tx.category.aggregate({
      where: { parentId },
      _max: { displayOrder: true },
    });
    return (result._max.displayOrder ?? -1) + 1;
  }

  private async audit(
    tx: Prisma.TransactionClient,
    actorId: string,
    action: string,
    record: string,
    details: Record<string, unknown>,
  ): Promise<void> {
    await tx.auditLog.create({
      data: { actorId, action, record, details: JSON.stringify(details) },
    });
  }

  private throwForUniqueConstraint(error: unknown): never {
    if (isUniqueConstraintError(error)) {
      throw new ConflictException(
        'A category with this name or slug already exists.',
      );
    }
    throw error;
  }
}
