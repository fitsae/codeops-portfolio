import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsInt,
  Min,
} from 'class-validator';

export class CreateOrderDto {
  @ApiProperty({
    example: 1,
    description: 'Restaurant id from GET /restaurants.',
  })
  @IsInt()
  @Min(1)
  restaurantId!: number;

  @ApiProperty({
    example: [1],
    description:
      '1–20 dish ids, all from that restaurant. The server computes the total; the client never sends a price.',
    type: [Number],
    minItems: 1,
    maxItems: 20,
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(20)
  @IsInt({ each: true })
  @Min(1, { each: true })
  dishIds!: number[];
}
