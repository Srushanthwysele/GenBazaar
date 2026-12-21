import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class InventoryUpdateDto {
  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  quantity!: number;

  @IsOptional()
  @IsIn(['set', 'increase', 'decrease'])
  operation?: 'set' | 'increase' | 'decrease';
}
