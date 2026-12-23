import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from './auth/auth-user.interface';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { CheckoutQuoteDto, CreateCheckoutOrderDto } from './dto/checkout.dto';
import { CheckoutService } from './checkout.service';

@ApiTags('checkout')
@ApiBearerAuth()
@Controller('checkout')
@UseGuards(JwtAuthGuard)
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @Get('options')
  options(
    @CurrentUser() user: AuthUser,
    @Query('pinCode') pinCode?: string,
  ) {
    this.assertCustomer(user);
    return this.checkout.options(pinCode);
  }

  @Post('quote')
  quote(@CurrentUser() user: AuthUser, @Body() input: CheckoutQuoteDto) {
    this.assertCustomer(user);
    return this.checkout.quote(user.id, input);
  }

  @Post('orders')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  createOrder(
    @CurrentUser() user: AuthUser,
    @Body() input: CreateCheckoutOrderDto,
  ) {
    this.assertCustomer(user);
    return this.checkout.createOrder(user.id, input);
  }

  private assertCustomer(user: AuthUser) {
    if (user.role !== 'customer') {
      throw new ForbiddenException('A customer account is required.');
    }
  }
}
