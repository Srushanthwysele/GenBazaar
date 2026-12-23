import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  const categoriesService = {
    list: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateStatus: jest.fn(),
    reorder: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [{ provide: CategoriesService, useValue: categoriesService }],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
  });

  it('allows the Admin category roles and blocks other Admin roles', () => {
    const categories = [{ id: 'category-id' }];
    categoriesService.list.mockReturnValue(categories);
    const user = {
      name: 'Admin',
      email: 'admin@example.com',
      id: '00000000-0000-4000-8000-000000000001',
      role: 'admin',
      status: 'active',
      adminRole: 'super_admin',
    } as const;
    expect(controller.list(user)).toBe(categories);
    expect(categoriesService.list).toHaveBeenCalledTimes(1);
    expect(() =>
      controller.list({ ...user, adminRole: 'verification_admin' }),
    ).toThrow(ForbiddenException);
  });
});
