import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from './auth/auth-user.interface';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import {
  CartItemDto,
  CartVersionDto,
  SyncCartDto,
  UpdateCartItemDto,
} from './dto/cart-item.dto';
import { CartService } from './cart.service';

@ApiTags('cart')
@ApiBearerAuth()
@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  getCart(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.cart.getCart(user.id);
  }

  @Post('items')
  @HttpCode(HttpStatus.OK)
  addItem(@CurrentUser() user: AuthUser, @Body() input: CartItemDto) {
    this.assertCustomer(user);
    return this.cart.addItem(user.id, input);
  }

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  synchronizeGuestCart(
    @CurrentUser() user: AuthUser,
    @Body() input: SyncCartDto,
  ) {
    this.assertCustomer(user);
    return this.cart.synchronizeGuestCart(user.id, input);
  }

  @Patch('items/:itemId')
  updateItem(
    @CurrentUser() user: AuthUser,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Body() input: UpdateCartItemDto,
  ) {
    this.assertCustomer(user);
    return this.cart.updateItem(user.id, itemId, input);
  }

  @Delete('items/:itemId')
  @HttpCode(HttpStatus.OK)
  removeItem(
    @CurrentUser() user: AuthUser,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
  ) {
    this.assertCustomer(user);
    return this.cart.removeItem(user.id, itemId);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  clearCart(@CurrentUser() user: AuthUser, @Body() input: CartVersionDto) {
    this.assertCustomer(user);
    return this.cart.clearCart(user.id, input.expectedCartUpdatedAt);
  }

  private assertCustomer(user: AuthUser): void {
    if (user.role !== 'customer') {
      throw new ForbiddenException('Customer access is required.');
    }
  }
}
