import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { OrderLineDto } from './order-line.dto';

export class CreateOrderDto {
  @IsString({ message: 'restaurantId must be a string' })
  @IsNotEmpty({ message: 'restaurantId must not be empty' })
  restaurantId: string;

  @IsString({ message: 'customerPhone must be a string' })
  @IsNotEmpty({ message: 'customerPhone must not be empty' })
  customerPhone: string;

  @IsOptional()
  @IsString({ message: 'area must be a string' })
  @IsNotEmpty({ message: 'area must not be empty' })
  area?: string;

  @IsArray({ message: 'lines must be an array' })
  @ArrayNotEmpty({ message: 'order must contain at least one line' })
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  lines: OrderLineDto[];

  @IsOptional()
  @IsInt({ message: 'tipSantim must be an integer' })
  @Min(0, { message: 'tipSantim must be at least 0' })
  tipSantim?: number;

  @IsOptional()
  @IsString({ message: 'notes must be a string' })
  notes?: string;
}
