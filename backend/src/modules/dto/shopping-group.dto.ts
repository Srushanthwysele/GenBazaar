import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ShoppingGroupType } from '@prisma/client';

export class CreateShoppingGroupDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEnum(ShoppingGroupType)
  type!: ShoppingGroupType;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/)
  deliveryAreaCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  deliveryAreaLabel?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(100)
  @Max(10000000)
  targetAmount?: number;
}

export class JoinShoppingGroupDto {
  @IsString()
  @MinLength(20)
  @MaxLength(100)
  invitationCode!: string;
}

export class JoinPublicShoppingGroupDto {
  @IsString()
  @Matches(/^\d{6}$/)
  areaCode!: string;
}

export class CreateGroupInvitationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  maxUses?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  expiresInDays?: number;
}

export class AddGroupCartItemDto {
  @IsUUID()
  productId!: string;

  @IsOptional()
  @IsUUID()
  variantId?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  quantity!: number;
}

export class UpdateGroupCartItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  quantity!: number;
}

export class CreateGroupPollDto {
  @IsString()
  @MinLength(5)
  @MaxLength(240)
  question!: string;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(8)
  @ArrayUnique()
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(120, { each: true })
  options!: string[];
}

export class VoteOnGroupPollDto {
  @IsUUID()
  optionId!: string;
}

export class GroupCheckoutDto {
  @IsUUID()
  addressId!: string;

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

export class GroupCheckoutQuoteDto {
  @IsUUID()
  addressId!: string;
}

export class GroupDiscountTierDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(10000000)
  minimumAmount!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(50)
  discountPercent!: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class DiscoverShoppingGroupsDto {
  @IsString()
  @Matches(/^\d{6}$/)
  areaCode!: string;
}

export class GroupOrderFiltersDto {
  @IsOptional()
  @IsUUID()
  groupId?: string;
}
