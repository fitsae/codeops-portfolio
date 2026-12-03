import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
  MaxLength,
} from 'class-validator';

export class CreateDishDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsNumber()
  @IsPositive()
  priceEtb: number;

  @IsString()
  @IsNotEmpty()
  category: string;

  @IsInt()
  @Min(1)
  restaurantId: number;

  @IsOptional()
  @IsBoolean()
  available?: boolean;
}
