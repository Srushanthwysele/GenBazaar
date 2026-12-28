import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class SellerOrderRejectionDto {
  @IsString()
  @Matches(/\S/, { message: 'A rejection reason is required.' })
  @MinLength(5)
  @MaxLength(500)
  reason!: string;
}
