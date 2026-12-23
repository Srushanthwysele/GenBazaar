import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import type { AuthUser } from './auth/auth-user.interface';
import {
  CreateCategoryDto,
  ReorderCategoriesDto,
  UpdateCategoryDto,
  UpdateCategoryStatusDto,
} from './dto/category.dto';
import { CategoriesService } from './categories.service';

@ApiTags('admin-categories')
@ApiBearerAuth()
@Controller('admin/categories')
@UseGuards(JwtAuthGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    this.assertCategoryAdmin(user);
    return this.categoriesService.list();
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() input: CreateCategoryDto) {
    this.assertCategoryAdmin(user);
    return this.categoriesService.create(input, user);
  }

  @Patch('reorder')
  reorder(@CurrentUser() user: AuthUser, @Body() input: ReorderCategoriesDto) {
    this.assertCategoryAdmin(user);
    return this.categoriesService.reorder(input, user);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() input: UpdateCategoryStatusDto,
  ) {
    this.assertCategoryAdmin(user);
    return this.categoriesService.updateStatus(id, input.active, user);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() input: UpdateCategoryDto,
  ) {
    this.assertCategoryAdmin(user);
    return this.categoriesService.update(id, input, user);
  }

  private assertCategoryAdmin(user: AuthUser): void {
    if (
      user.role !== 'admin' ||
      user.status !== 'active' ||
      !['super_admin', 'operations_admin'].includes(user.adminRole ?? '')
    ) {
      throw new ForbiddenException('An authorized Admin account is required.');
    }
  }
}
