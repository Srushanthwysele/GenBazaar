import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Body,
  ForbiddenException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import type { AuthUser } from './auth/auth-user.interface';
import { InventoryUpdateDto } from './dto/inventory-update.dto';
import { SellersService } from './sellers.service';

@ApiTags('seller inventory')
@ApiBearerAuth()
@Controller('seller/inventory')
@UseGuards(JwtAuthGuard)
export class SellerInventoryController {
  constructor(private readonly sellers: SellersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    this.assertSeller(user);
    return this.sellers.listInventory(user.id);
  }

  @Get(':productId')
  get(
    @CurrentUser() user: AuthUser,
    @Param('productId', new ParseUUIDPipe()) productId: string,
  ) {
    this.assertSeller(user);
    return this.sellers.getInventory(user.id, productId);
  }

  @Patch(':productId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Body() input: InventoryUpdateDto,
  ) {
    this.assertSeller(user);
    return this.sellers.updateInventory(user.id, productId, input);
  }

  private assertSeller(user: AuthUser): void {
    if (user.role !== 'seller') {
      throw new ForbiddenException('Seller access is required.');
    }
  }
}
