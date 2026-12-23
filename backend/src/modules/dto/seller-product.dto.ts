import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class SellerProductImageDto {
  @IsString()
  @MaxLength(2048)
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  altText?: string;
}

export class SellerProductDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(180)
  name?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(1200)
  description?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsUUID()
  parentCategoryId?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @Type(() => Number)
  @Min(0)
  @Max(9999999999.99)
  price?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  quantity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  productCode?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  brand?: string | null;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  @Max(9999999999.99)
  mrp?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  lowStockAlert?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  productAttributes?: string | null;

  @IsOptional()
  @IsObject()
  fashionAttributes?: Record<string, string> | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => SellerProductImageDto)
  images?: SellerProductImageDto[];

  @IsOptional()
  @IsBoolean()
  submitForReview?: boolean;
}
