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
  @IsIn(CATEGORIES)
  category!: Category;

  @IsNumber()
  @Min(0)
  @Max(1)
  confidence!: number;
}
