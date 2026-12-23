import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CategoriesService } from './categories.service';

describe('CategoriesService', () => {
  let service: CategoriesService;
  const tx = {
    category: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      aggregate: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    auditLog: { create: jest.fn() },
  };
  const prisma = {
    category: tx.category,
    auditLog: tx.auditLog,
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (callback: (transaction: typeof tx) => unknown) => callback(tx),
    );
    tx.category.aggregate.mockResolvedValue({ _max: { displayOrder: null } });
    tx.category.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: '00000000-0000-4000-8000-000000000010', ...data, parent: null }),
    );
    tx.auditLog.create.mockResolvedValue({});
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  it('creates a normalized root category and appends its display order', async () => {
    tx.category.findFirst.mockResolvedValue(null);
    const actor = {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Synthetic admin',
      email: 'admin@example.test',
      role: 'admin' as const,
      adminRole: 'super_admin',
      status: 'active',
    };

    await service.create({ name: 'Fashion – Men' }, actor);

    expect(tx.category.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Fashion – Men',
          slug: 'fashion-men',
          parentId: null,
          displayOrder: 0,
          active: true,
        }),
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalled();
  });

  it('rejects duplicate names and parent categories that are already subcategories', async () => {
    tx.category.findFirst.mockResolvedValueOnce({ id: 'existing-id' });
    const actor = {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Synthetic admin',
      email: 'admin@example.test',
      role: 'admin' as const,
      adminRole: 'super_admin',
      status: 'active',
    };

    await expect(
      service.create({ name: 'Duplicate category' }, actor),
    ).rejects.toBeInstanceOf(ConflictException);

    tx.category.findFirst.mockResolvedValueOnce(null);
    tx.category.findUnique.mockResolvedValueOnce({
      id: '00000000-0000-4000-8000-000000000020',
      parentId: '00000000-0000-4000-8000-000000000021',
      active: true,
    });
    await expect(
      service.create(
        {
          name: 'Nested category',
          parentId: '00000000-0000-4000-8000-000000000020',
        },
        actor,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
