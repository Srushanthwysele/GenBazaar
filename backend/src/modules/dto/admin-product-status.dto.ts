import { IsIn } from 'class-validator';

export class AdminProductStatusDto {
  @IsIn(['approved', 'rejected', 'inactive'])
  status!: 'approved' | 'rejected' | 'inactive';
}
