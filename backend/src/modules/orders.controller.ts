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
import { CheckoutService } from './checkout.service';
import { CustomerOrderCancellationDto } from './dto/customer-order-cancellation.dto';
import { OrdersQueryDto } from './dto/orders-query.dto';
import { OrdersService } from './orders.service';

@ApiTags('customer-orders')
@ApiBearerAuth()
@Controller('customers/me/orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly checkout: CheckoutService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: OrdersQueryDto) {
    this.assertCustomer(user);
    return this.orders.listCustomerOrders(user.id, query);
  }

  @Get(':orderId')
  get(
    @CurrentUser() user: AuthUser,
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
  ) {
    this.assertCustomer(user);
    return this.orders.getCustomerOrder(user.id, orderId);
  }

  @Post(':orderId/cancel')
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @Body() input?: CustomerOrderCancellationDto,
  ) {
    this.assertCustomer(user);
    return this.checkout.cancelCheckout(user.id, orderId, input?.reason);
  }

  private assertCustomer(user: AuthUser) {
    if (user.role !== 'customer') {
      throw new ForbiddenException('Customer access is required.');
    }
  }
}
