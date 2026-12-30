import { IsEnum } from 'class-validator';
import { CustomerShoppingMode } from '@prisma/client';

export class CustomerShoppingPreferencesDto {
  @IsEnum(CustomerShoppingMode)
  shoppingMode!: CustomerShoppingMode;
}
