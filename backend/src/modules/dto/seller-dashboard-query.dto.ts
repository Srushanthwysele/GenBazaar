import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { OrdersQueryDto } from './orders-query.dto';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export class SellerDashboardQueryDto {
  @IsOptional()
  @IsDateString()
  @Matches(ISO_DATE)
  from?: string;

  @IsOptional()
  @IsDateString()
  @Matches(ISO_DATE)
  to?: string;

  @IsOptional()
  @IsIn(['daily', 'weekly', 'monthly'])
  granularity?: 'daily' | 'weekly' | 'monthly';
}

export class SellerDashboardOrdersQueryDto extends OrdersQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @IsIn(['date', 'amount'])
  sortBy: 'date' | 'amount' = 'date';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder: 'asc' | 'desc' = 'desc';
}
