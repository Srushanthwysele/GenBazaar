import { IsDateString, IsIn } from 'class-validator';

export class AdminProductCollectionTierDto {
  @IsIn(['STANDARD', 'PREMIUM', 'LUXURY'])
  collectionTier!: 'STANDARD' | 'PREMIUM' | 'LUXURY';

  @IsDateString()
  expectedUpdatedAt!: string;
}
