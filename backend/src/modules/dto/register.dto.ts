import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class AgreementAcceptanceDto {
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  version!: string;

  @IsDateString()
  acceptedAt!: string;
}

export class RegisterDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @IsEmail()
  @MaxLength(320)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsIn(['customer', 'seller'])
  role!: 'customer' | 'seller';

  @IsString()
  @Matches(/^\+91[6-9]\d{9}$/)
  phoneNumber!: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  businessName?: string;

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsIn(['individual', 'shop_owner', 'manufacturer_wholesaler'])
  sellerType?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  selectedProductTypes?: string[];

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsArray()
  @IsString({ each: true })
  selectedHealthTypes?: string[];

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsArray()
  @IsString({ each: true })
  conditionalIds?: string[];

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsIn(['gst_registered', 'gst_enrolment'])
  gstStatus?: string;

  @IsOptional()
  @Matches(/^\d{2}[A-Z0-9]{13}$/)
  gstNumber?: string;

  @IsOptional()
  @IsBoolean()
  gstEligibilityConfirmed?: boolean;

  @IsOptional()
  @IsIn(['medical_shop', 'general_store'])
  healthBusinessType?: string;

  @IsOptional()
  @IsBoolean()
  healthLegalDeclaration?: boolean;

  @IsOptional()
  @IsBoolean()
  restrictedDrugDeclaration?: boolean;

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsBoolean()
  sellerChecklistAcknowledged?: boolean;

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsBoolean()
  sellerDeclarationAccepted?: boolean;

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @ValidateNested()
  @Type(() => AgreementAcceptanceDto)
  agreementAcceptance?: AgreementAcceptanceDto;
}
