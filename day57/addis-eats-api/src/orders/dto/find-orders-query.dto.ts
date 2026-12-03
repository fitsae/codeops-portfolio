import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/**
 * Query parameters for every collection endpoint.
 *
 * Conventions (see docs/api-standard.md):
 *   - Multi-value filters use commas: ?status=PENDING,CONFIRMED
 *   - Sort uses a leading minus for descending: ?sort=-totalSantim
 *   - Fields projection uses commas: ?fields=id,totalSantim,status
 *   - Paging: ?limit=20&offset=0, limit capped at 100
 */
export class FindOrdersQuery {
  @IsOptional()
  @IsString({ message: 'status must be a comma-separated string' })
  status?: string;

  @IsOptional()
  @IsString({ message: 'area must be a comma-separated string' })
  area?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit must be an integer' })
  @Min(1, { message: 'limit must be at least 1' })
  @Max(100, { message: 'limit must not exceed 100' })
  limit: number = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'offset must be an integer' })
  @Min(0, { message: 'offset must be at least 0' })
  offset: number = 0;

  @IsOptional()
  @IsString({
    message: 'sort must be a field name, optionally prefixed with -',
  })
  sort?: string;

  @IsOptional()
  @IsString({ message: 'fields must be a comma-separated list' })
  fields?: string;
}
