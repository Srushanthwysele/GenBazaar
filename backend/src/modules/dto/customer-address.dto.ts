import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CustomerAddressDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  house!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  street!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  landmark?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  city!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  state!: string;

  @IsString()
  @Matches(/^\d{6}$/)
  pinCode!: string;

  @IsOptional()
  @IsIn(['Home', 'Work', 'Other'])
  label?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
