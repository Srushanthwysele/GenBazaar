import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsOptional,
  IsObject,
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
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsEmail()
  @MaxLength(320)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ValidateIf((value: RegisterDto) => value.role === 'customer' || value.role === 'seller')
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  confirmPassword!: string;

  @IsIn(['customer', 'seller'])
  role!: 'customer' | 'seller';

  @IsBoolean()
  policyAccepted!: boolean;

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

  @IsOptional()
  @IsObject()
  selectedSubcategories?: Record<string, string[]>;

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

  @ValidateIf((value: RegisterDto) => value.role === 'seller' && value.gstStatus === 'gst_registered')
  @IsOptional()
  @Matches(/^\d{2}[A-Z0-9]{13}$/i)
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
  @IsBoolean()
  sellerAuthorised?: boolean;

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsBoolean()
  eSignConsent?: boolean;

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @ValidateNested()
  @Type(() => AgreementAcceptanceDto)
  agreementAcceptance?: AgreementAcceptanceDto;

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsString()
  @MaxLength(160)
  signatureReference?: string;

  @ValidateIf((value: RegisterDto) => value.role === 'seller')
  @IsString()
  @MaxLength(120000)
  @Matches(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/)
  signatureData?: string;
}
