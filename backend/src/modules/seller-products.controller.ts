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
import type { AuthUser } from './auth/auth-user.interface';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { SellerProductDto } from './dto/seller-product.dto';
import { SellerProductStatusDto } from './dto/seller-product-status.dto';
import { SellerProductsService } from './seller-products.service';

@ApiTags('seller products')
@ApiBearerAuth()
@Controller('seller/products')
@UseGuards(JwtAuthGuard)
export class SellerProductsController {
  constructor(private readonly products: SellerProductsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    this.assertSeller(user);
    return this.products.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() input: SellerProductDto) {
    this.assertSeller(user);
    return this.products.create(user.id, input);
  }

  @Patch(':productId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Body() input: SellerProductDto,
  ) {
    this.assertSeller(user);
    return this.products.update(user.id, productId, input);
  }

  @Patch(':productId/status')
  setStatus(
    @CurrentUser() user: AuthUser,
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Body() input: SellerProductStatusDto,
  ) {
    this.assertSeller(user);
    return this.products.setStatus(user.id, productId, input.status);
  }

  @Patch(':productId/archive')
  archive(
    @CurrentUser() user: AuthUser,
    @Param('productId', new ParseUUIDPipe()) productId: string,
  ) {
    this.assertSeller(user);
    return this.products.archive(user.id, productId);
  }

  private assertSeller(user: AuthUser) {
    if (user.role !== 'seller') {
      throw new ForbiddenException('Seller access is required.');
    }
  }
}
