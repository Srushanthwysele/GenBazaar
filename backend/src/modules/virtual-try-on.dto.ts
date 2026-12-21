import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const TRY_ON_CATEGORIES = ['fashion-men', 'fashion-women'] as const;
export const TRY_ON_GARMENT_CATEGORIES = ['tops', 'bottoms', 'one-pieces'] as const;

export class CreateVirtualTryOnDto {
  @IsString()
  @MaxLength(180)
  productId!: string;

  @IsString()
  @MaxLength(180)
  productName!: string;

  @IsIn(TRY_ON_CATEGORIES)
  productCategory!: (typeof TRY_ON_CATEGORIES)[number];

  @IsOptional()
  @IsIn(TRY_ON_GARMENT_CATEGORIES)
  garmentCategory?: (typeof TRY_ON_GARMENT_CATEGORIES)[number];

  @IsString()
  @MaxLength(2048)
  productImageUrl!: string;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  consent!: boolean;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  adultConfirmed!: boolean;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  idempotencyKey!: string;
}

export class UpdateVirtualTryOnSettingsDto {
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(20)
  dailyLimit?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(500)
  dailySpendLimitCredits?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(5000)
  monthlySpendLimitCredits?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(1000000)
  estimatedCostPerCredit?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(6)
  concurrencyLimit?: number;
}
