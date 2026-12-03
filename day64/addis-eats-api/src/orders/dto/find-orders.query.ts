import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ORDER_STATUSES, type OrderStatus } from '../order';

export const AREAS = ['bole', 'kirkos', 'yeka', 'arada'] as const;

export class FindOrdersQuery {
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  status?: OrderStatus;

  // Orders do not store an area yet. The filter is accepted and validated so the query contract is complete.
  @IsOptional()
  @IsIn(AREAS)
  area?: (typeof AREAS)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;

  // Leading minus means descending, for example sort=-totalSantim.
  @IsOptional()
  @IsIn(['totalSantim', '-totalSantim', 'id', '-id'])
  sort?: string;
}
