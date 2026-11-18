import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class OrderLineDto {
  @IsString({ message: 'dishId must be a string' })
  @IsNotEmpty({ message: 'dishId must not be empty' })
  dishId: string;

  @Type(() => Number)
  @IsInt({ message: 'quantity must be an integer number' })
  @Min(1, { message: 'quantity must be at least 1' })
  @Max(99, { message: 'quantity must not exceed 99' })
  quantity: number;

  @IsOptional()
  @IsString({ message: 'notes must be a string' })
  notes?: string;
}
