import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CreateDishDto {
  @ApiProperty({ example: 'Matrix Dish' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 45000 })
  @IsInt()
  @Min(1)
  priceSantim!: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  restaurantId!: number;
}
