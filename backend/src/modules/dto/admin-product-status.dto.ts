import {
  IsDateString,
  IsIn,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class AdminProductStatusDto {
  @IsIn(['approved', 'rejected', 'inactive'])
  status!: 'approved' | 'rejected' | 'inactive';

  @ValidateIf((input: AdminProductStatusDto) => input.status === 'rejected')
  @IsString()
  @MaxLength(1000)
  reason?: string;

  @IsDateString()
  expectedUpdatedAt!: string;
}
