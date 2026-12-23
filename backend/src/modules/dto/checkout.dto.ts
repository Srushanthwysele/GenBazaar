import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CheckoutItemDto {
  @IsUUID()
  productId!: string;

  @IsOptional()
  @IsUUID()
  variantId?: string;

  @IsInt()
  @Min(1)
  @Max(99)
  quantity!: number;
}

export class CheckoutQuoteDto {
  @IsUUID()
  addressId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items!: CheckoutItemDto[];

  @IsOptional()
  @IsString()
  @MaxLength(40)
  couponCode?: string;
}

export class CreateCheckoutOrderDto extends CheckoutQuoteDto {
  @IsUUID()
  requestId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  recipientName!: string;

  @IsString()
  @Matches(/^(?:\+91)?[6-9]\d{9}$/)
  recipientPhone!: string;

  @IsIn(['CASH_ON_DELIVERY'])
  paymentMethod!: 'CASH_ON_DELIVERY';
}
