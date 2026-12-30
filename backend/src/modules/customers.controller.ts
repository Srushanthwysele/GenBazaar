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
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from './auth/auth-user.interface';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { CustomerAddressDto } from './dto/customer-address.dto';
import { DeactivateCustomerAccountDto } from './dto/deactivate-customer-account.dto';
import { DeleteCustomerAccountDto } from './dto/delete-customer-account.dto';
import { UpdateCustomerProfileDto } from './dto/update-customer-profile.dto';
import { ChangeCustomerPasswordDto } from './dto/change-customer-password.dto';
import { CustomerShoppingPreferencesDto } from './dto/customer-shopping-preferences.dto';
import { CustomersService } from './customers.service';

@ApiTags('customers')
@ApiBearerAuth()
@Controller('customers')
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get('me')
  getProfile(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.customersService.getProfile(user.id);
  }

  @Patch('me')
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body() input: UpdateCustomerProfileDto,
  ) {
    this.assertCustomer(user);
    return this.customersService.updateProfile(user.id, input);
  }

  @Get('me/shopping-preferences')
  shoppingPreferences(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.customersService.getShoppingPreferences(user.id);
  }

  @Patch('me/shopping-preferences')
  updateShoppingPreferences(
    @CurrentUser() user: AuthUser,
    @Body() input: CustomerShoppingPreferencesDto,
  ) {
    this.assertCustomer(user);
    return this.customersService.updateShoppingPreferences(
      user.id,
      input.shoppingMode,
    );
  }

  @Post('me/elite-membership')
  @HttpCode(HttpStatus.OK)
  activateEliteMembership(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.customersService.activateEliteMembership(user.id);
  }

  @Patch('me/password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  changePassword(
    @CurrentUser() user: AuthUser,
    @Body() input: ChangeCustomerPasswordDto,
  ) {
    this.assertCustomer(user);
    return this.customersService.changePassword(user.id, input);
  }

  @Post('me/deactivate')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  deactivateAccount(
    @CurrentUser() user: AuthUser,
    @Body() input: DeactivateCustomerAccountDto,
  ) {
    this.assertCustomer(user);
    return this.customersService.deactivateAccount(user.id, input);
  }

  @Delete('me/account')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  deleteAccount(
    @CurrentUser() user: AuthUser,
    @Body() input: DeleteCustomerAccountDto,
  ) {
    this.assertCustomer(user);
    return this.customersService.deleteAccount(user.id, input);
  }

  @Get('me/wishlist')
  getWishlist(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.customersService.getWishlist(user.id);
  }

  @Post('me/wishlist/:productId')
  @HttpCode(HttpStatus.CREATED)
  addWishlistItem(
    @CurrentUser() user: AuthUser,
    @Param('productId', new ParseUUIDPipe()) productId: string,
  ) {
    this.assertCustomer(user);
    return this.customersService.addWishlistItem(user.id, productId);
  }

  @Delete('me/wishlist/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeWishlistItem(
    @CurrentUser() user: AuthUser,
    @Param('productId', new ParseUUIDPipe()) productId: string,
  ): Promise<void> {
    this.assertCustomer(user);
    return this.customersService.removeWishlistItem(user.id, productId);
  }

  @Get('me/addresses')
  listAddresses(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.customersService.listAddresses(user.id);
  }

  @Post('me/addresses')
  createAddress(
    @CurrentUser() user: AuthUser,
    @Body() input: CustomerAddressDto,
  ) {
    this.assertCustomer(user);
    return this.customersService.createAddress(user.id, input);
  }

  @Patch('me/addresses/:id')
  updateAddress(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) addressId: string,
    @Body() input: CustomerAddressDto,
  ) {
    this.assertCustomer(user);
    return this.customersService.updateAddress(user.id, addressId, input);
  }

  @Delete('me/addresses/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteAddress(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) addressId: string,
  ) {
    this.assertCustomer(user);
    return this.customersService.deleteAddress(user.id, addressId);
  }

  private assertCustomer(user: AuthUser): void {
    if (user.role !== 'customer') {
      throw new ForbiddenException('A customer account is required.');
    }
  }
}
