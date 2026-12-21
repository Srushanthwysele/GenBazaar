import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from './auth/auth-user.interface';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { CheckoutDto } from './dto/checkout.dto';
import { CheckoutService } from './checkout.service';

@ApiTags('checkout')
@ApiBearerAuth()
@Controller('checkout')
@UseGuards(JwtAuthGuard)
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() input: CheckoutDto) {
    if (user.role !== 'customer') {
      throw new ForbiddenException('Customer access is required.');
    }
    return this.checkout.createCheckout(user.id, input);
  }

  @Post(':orderId/cancel')
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
  ) {
    if (user.role !== 'customer') {
      throw new ForbiddenException('Customer access is required.');
    }
    return this.checkout.cancelCheckout(user.id, orderId);
  }

  @Get(':orderId')
  get(
    @CurrentUser() user: AuthUser,
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
  ) {
    if (user.role !== 'customer') {
      throw new ForbiddenException('Customer access is required.');
    }
    return this.checkout.getCheckout(user.id, orderId);
  }
}
