import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNumber, Max, Min } from 'class-validator';

export const CATEGORIES = [
  'billing',
  'delivery',
  'food_quality',
  'account',
  'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export class TriageResultDto {
  @ApiProperty({ example: 'delivery', enum: CATEGORIES })
  @IsIn(CATEGORIES)
  category!: Category;

  @ApiProperty({ example: 0.91, minimum: 0, maximum: 1 })
  @IsNumber()
  @Min(0)
  @Max(1)
  confidence!: number;
}
