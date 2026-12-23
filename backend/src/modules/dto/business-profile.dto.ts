import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const SELLER_TYPES = ['individual', 'shop_owner', 'manufacturer_wholesaler'];

export class BusinessProfilePhotosDto {
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  logo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  cover?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  exterior?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  interior?: string | null;
}

export class BusinessProfileDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  shopName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  ownerName?: string | null;

  @ValidateIf(
    (_object, value) => value !== undefined && value !== null && value !== '',
  )
  @IsString()
  @IsIn(SELLER_TYPES)
  businessType?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  subcategory?: string | null;

  @ValidateIf(
    (_object, value) => value !== undefined && value !== null && value !== '',
  )
  @Type(() => Number)
  @IsInt()
  @Min(1800)
  @Max(new Date().getFullYear())
  yearEstablished?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(800)
  description?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  categoryIds?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(180)
  addressLine?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  area?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  landmark?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  district?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  state?: string | null;

  @ValidateIf(
    (_object, value) => value !== undefined && value !== null && value !== '',
  )
  @IsString()
  @Matches(/^\d{6}$/)
  postalCode?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  pickupAddress?: string | null;

  @ValidateIf(
    (_object, value) => value !== undefined && value !== null && value !== '',
  )
  @IsString()
  @Matches(/^(?=(?:.*\d){8})[+0-9() -]{8,18}$/)
  ownerPhone?: string | null;

  @ValidateIf(
    (_object, value) => value !== undefined && value !== null && value !== '',
  )
  @IsString()
  @Matches(/^(?=(?:.*\d){8})[+0-9() -]{8,18}$/)
  businessPhone?: string | null;

  @ValidateIf(
    (_object, value) => value !== undefined && value !== null && value !== '',
  )
  @IsEmail()
  @MaxLength(150)
  email?: string | null;

  @ValidateIf(
    (_object, value) => value !== undefined && value !== null && value !== '',
  )
  @IsString()
  @Matches(/^(?=(?:.*\d){8})[+0-9() -]{8,18}$/)
  whatsapp?: string | null;

  @IsOptional()
  @IsObject()
  openingHours?: Record<string, unknown> | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => BusinessProfilePhotosDto)
  photos?: BusinessProfilePhotosDto;
}
