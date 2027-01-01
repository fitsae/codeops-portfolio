import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { ORDER_STATUSES, type OrderStatus } from '../order';

export class UpdateStatusDto {
  @ApiProperty({
    example: 'PREPARING',
    enum: ORDER_STATUSES,
    description:
      'Restaurant may set PREPARING; courier may set OUT_FOR_DELIVERY or DELIVERED; staff may set any status.',
  })
  @IsIn(ORDER_STATUSES)
  status!: OrderStatus;
}
