import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsTeleBirrNumber } from '../../common/validators/is-telebirr-number.decorator';
import { IsSantim } from '../../common/validators/is-santim.decorator';
import { OrderLineDto } from './order-line.dto';

export enum PaymentMethod {
  TELEBIRR = 'TELEBIRR',
  CASH = 'CASH',
}

export enum DeliveryType {
  DELIVERY = 'DELIVERY',
  PICKUP = 'PICKUP',
}

export class CreateOrderDto {
  @IsString({ message: 'restaurantId must be a string' })
  @IsNotEmpty({ message: 'restaurantId must not be empty' })
  restaurantId: string;

  @IsTeleBirrNumber()
  customerPhone: string;

  @IsEnum(PaymentMethod, {
    message:
      'paymentMethod must be one of the following values: TELEBIRR, CASH',
  })
  paymentMethod: PaymentMethod;

  @IsEnum(DeliveryType, {
    message:
      'deliveryType must be one of the following values: DELIVERY, PICKUP',
  })
  deliveryType: DeliveryType;

  // CROSS-FIELD RULE — see README for justification
  @ValidateIf((o) => o.deliveryType === DeliveryType.DELIVERY)
  @IsNotEmpty({ message: 'deliveryAddress is required for DELIVERY orders' })
  deliveryAddress?: string;

  @IsArray({ message: 'lines must be an array' })
  @ArrayNotEmpty({ message: 'order must contain at least one line' })
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  lines: OrderLineDto[];

  @IsOptional()
  @IsSantim()
  tipSantim?: number;

  @IsOptional()
  @IsString({ message: 'notes must be a string' })
  notes?: string;
}
