import { IsString, MaxLength, Matches } from 'class-validator';

export class SellerSignatureDto {
  @IsString()
  @MaxLength(160)
  signatureReference!: string;

  @IsString()
  @MaxLength(120000)
  @Matches(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/)
  signatureData!: string;
}
