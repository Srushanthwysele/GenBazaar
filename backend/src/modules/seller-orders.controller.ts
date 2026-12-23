import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from './auth/auth-user.interface';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { OrdersQueryDto } from './dto/orders-query.dto';
import { SellerOrderRejectionDto } from './dto/seller-order-rejection.dto';
import { OrdersService } from './orders.service';

@ApiTags('seller-orders')
@ApiBearerAuth()
@Controller('seller/orders')
@UseGuards(JwtAuthGuard)
export class SellerOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: OrdersQueryDto) {
    this.assertSeller(user);
    return this.orders.listSellerOrders(user.id, query);
  }

  @Get(':sellerOrderId')
  get(
    @CurrentUser() user: AuthUser,
    @Param('sellerOrderId', new ParseUUIDPipe()) sellerOrderId: string,
  ) {
    this.assertSeller(user);
    return this.orders.getSellerOrder(user.id, sellerOrderId);
  }

  @Post(':sellerOrderId/reject')
  reject(
    @CurrentUser() user: AuthUser,
    @Param('sellerOrderId', new ParseUUIDPipe()) sellerOrderId: string,
    @Body() input: SellerOrderRejectionDto,
  ) {
    this.assertSeller(user);
    return this.orders.rejectSellerOrder(
      user.id,
      sellerOrderId,
      input.reason,
    );
  }

  private assertSeller(user: AuthUser) {
    if (user.role !== 'seller') {
      throw new ForbiddenException('Seller access is required.');
    }
  }
}
