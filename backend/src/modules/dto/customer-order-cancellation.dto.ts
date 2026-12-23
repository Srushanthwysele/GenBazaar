import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CustomerOrderCancellationDto {
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'A cancellation reason cannot be blank.' })
  @MinLength(5)
  @MaxLength(500)
  reason?: string;
}
