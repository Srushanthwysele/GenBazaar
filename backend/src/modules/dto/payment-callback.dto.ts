import { IsOptional, IsString, MaxLength } from 'class-validator';

export class PaymentCallbackDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  providerRef?: string;
}
