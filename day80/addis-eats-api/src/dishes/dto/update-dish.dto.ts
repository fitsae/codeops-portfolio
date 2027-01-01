import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateDishDto {
  @ApiPropertyOptional({ example: 'Updated Doro Wat' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ example: 46000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  priceSantim?: number;
}
