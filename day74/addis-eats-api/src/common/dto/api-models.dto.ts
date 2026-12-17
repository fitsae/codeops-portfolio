import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 404 }) statusCode!: number;
  @ApiProperty({ example: 'Not Found' }) error!: string;
  @ApiProperty({ example: 'Order not found' }) message!: string | string[];
  @ApiProperty({ example: '/api/orders/999' }) path!: string;
  @ApiProperty({ example: '2026-12-16T12:00:00.000Z' }) timestamp!: string;
  @ApiProperty({ example: '6f1c2d8e-...' }) requestId!: string;
}

export class DishDto {
  @ApiProperty({ example: 1 }) id!: number;
  @ApiProperty({ example: 1 }) restaurantId!: number;
  @ApiProperty({ example: 'Doro Wat' }) name!: string;
  @ApiProperty({ example: 45000 }) priceSantim!: number;
}

export class RestaurantDto {
  @ApiProperty({ example: 1 }) id!: number;
  @ApiProperty({ example: 'Habesha Kitchen' }) name!: string;
}

export class OrderDto {
  @ApiProperty({ example: 1 }) id!: number;
  @ApiProperty({ example: 'u-1' }) customerId!: string;
  @ApiProperty({ example: 1 }) restaurantId!: number;
  @ApiPropertyOptional({ example: 'u-3' }) courierId?: string;
  @ApiProperty({
    example: 'PENDING',
    enum: [
      'PENDING',
      'PREPARING',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED',
    ],
  })
  status!: string;
  @ApiProperty({ example: 45000 }) totalSantim!: number;
}

export class PublicUserDto {
  @ApiProperty({ example: 'u-1' }) id!: string;
  @ApiProperty({ example: 'Abebe Kebede' }) name!: string;
  @ApiProperty({ example: 'abebe@addiseats.test' }) email!: string;
  @ApiProperty({ example: ['customer'], type: [String] }) roles!: string[];
}

export class TokenPairDto {
  @ApiProperty({ example: 'access-token-from-login' }) accessToken!: string;
  @ApiProperty({ example: 'refresh-token-from-login' }) refreshToken!: string;
}

export class AuthUserDto {
  @ApiProperty({ example: 'u-1' }) id!: string;
  @ApiProperty({ example: ['customer'], type: [String] }) roles!: string[];
  @ApiPropertyOptional({ example: 1 }) restaurantId?: number;
}

export class SupportMessageAcceptedDto {
  @ApiProperty({ example: 1 }) id!: number;
  @ApiProperty({ example: 'PENDING_TRIAGE' }) status!: 'PENDING_TRIAGE';
}

export class SupportMessageDto {
  @ApiProperty({ example: 1 }) id!: number;
  @ApiProperty({ example: 'Abebe' }) name!: string;
  @ApiProperty({ example: '+251911234567' }) phone!: string;
  @ApiProperty({ example: 'My order is late' }) message!: string;
  @ApiProperty({
    example: 'CLASSIFIED',
    enum: ['PENDING_TRIAGE', 'CLASSIFIED', 'FALLBACK'],
  })
  status!: string;
  @ApiPropertyOptional({ example: 'delivery' }) category?: string;
  @ApiPropertyOptional({ example: 0.91 }) confidence?: number;
  @ApiPropertyOptional({ example: 'keyword match' }) reason?: string;
  @ApiProperty({ example: '2026-12-16T12:00:00.000Z' }) createdAt!: string;
}

export class ImageUploadResponseDto {
  @ApiProperty({ example: 'uuid.webp' }) imageKey!: string;
  @ApiProperty({ example: 'uuid-thumb.webp' }) thumbKey!: string;
}

export class MaintenanceSweepDto {
  @ApiProperty({ example: true }) queued!: true;
  @ApiProperty({ example: 'sweep-orphans-manual-1765900000000' })
  jobId!: string;
}

export class DevMailDto {
  @ApiProperty({ example: 'a***@addiseats.test' }) to!: string;
  @ApiProperty({ example: 'Order 1 confirmed — Habesha Kitchen' })
  subject!: string;
  @ApiProperty({ example: '<p>...</p>' }) html!: string;
  @ApiProperty({ example: 'Order 1 confirmed' }) text!: string;
  @ApiProperty({ example: 'order-placed:1' }) idempotencyKey!: string;
}

export class OkResponseDto {
  @ApiProperty({ example: true }) ok!: boolean;
  @ApiPropertyOptional({ example: 'staff area' }) message?: string;
}

export class AreaResponseDto {
  @ApiProperty({ example: 'Bole' }) area!: string;
}

export class BlockResponseDto {
  @ApiProperty({ example: 100 }) blockedMs!: number;
}

export class OffloadResponseDto {
  @ApiProperty({ example: 100 }) spunMs!: number;
}
export class SlowResponseDto {
  @ApiProperty({
    example: 100,
    description: 'The number of milliseconds the handler waited.',
  })
  waitedMs!: number;
}
