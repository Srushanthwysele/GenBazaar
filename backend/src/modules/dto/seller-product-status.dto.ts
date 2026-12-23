import { IsIn } from 'class-validator';

export class SellerProductStatusDto {
  @IsIn(['active', 'inactive'])
  status!: 'active' | 'inactive';
}
