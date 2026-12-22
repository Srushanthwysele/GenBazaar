import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAdminCustomerStatusDto {
  @ApiProperty({ enum: ['active', 'suspended'] })
  @IsIn(['active', 'suspended'])
  status!: 'active' | 'suspended';

  @ApiPropertyOptional({
    enum: [
      'Fake orders',
      'Payment fraud',
      'Abusive behaviour',
      'Too many returns',
      'Other',
    ],
  })
  @IsOptional()
  @IsIn([
    'Fake orders',
    'Payment fraud',
    'Abusive behaviour',
    'Too many returns',
    'Other',
  ])
  reason?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateAdminSellerStatusDto {
  @ApiProperty({ enum: ['approve', 'reject', 'suspend', 'reactivate'] })
  @IsIn(['approve', 'reject', 'suspend', 'reactivate'])
  action!: 'approve' | 'reject' | 'suspend' | 'reactivate';

  @ApiPropertyOptional({
    enum: [
      'Invalid documents',
      'Fake products',
      'Poor quality',
      'Late or missing deliveries',
      'Fraud',
      'Customer complaints',
      'Other',
    ],
  })
  @IsOptional()
  @IsIn([
    'Invalid documents',
    'Fake products',
    'Poor quality',
    'Late or missing deliveries',
    'Fraud',
    'Customer complaints',
    'Other',
  ])
  reason?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateAdminSellerDocumentDto {
  @ApiProperty({ enum: ['approved', 'changes_requested', 'rejected'] })
  @IsIn(['approved', 'changes_requested', 'rejected'])
  status!: 'approved' | 'changes_requested' | 'rejected';

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}
