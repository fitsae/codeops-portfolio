import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthUser } from '../auth/jwt.strategy';
import { Roles } from '../common/decorators/roles.decorator';
import { ErrorResponseDto, OrderDto } from '../common/dto/api-models.dto';
import { CheckPolicy } from './check-policy.decorator';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import type { Order } from './order';
import { OrdersService } from './orders.service';

type PolicyRequest = Request & { user: AuthUser; order: Order };

const ALL_ROLES = ['customer', 'courier', 'restaurant', 'staff'];

@ApiTags('orders')
@ApiBearerAuth('bearer')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Roles('customer')
  @ApiOperation({ summary: 'Place an order (customer)' })
  @ApiCreatedResponse({
    type: OrderDto,
    description: 'Order placed; confirmation email queued.',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Unknown restaurant or dish, or a dish from another restaurant.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiForbiddenResponse({ type: ErrorResponseDto, description: 'Caller is not a customer.' })
  @Post()
  create(
    @Req() req: Request & { user: AuthUser },
    @Body() dto: CreateOrderDto,
  ): Promise<Order> {
    return this.orders.create(req.user.id, dto);
  }

  @Roles(...ALL_ROLES)
  @ApiOperation({ summary: 'List the orders the caller is allowed to see' })
  @ApiOkResponse({ type: OrderDto, isArray: true, description: 'Visible orders.' })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @Get()
  list(@Req() req: Request & { user: AuthUser }): Promise<Order[]> {
    return this.orders.findVisibleTo(req.user);
  }

  @Roles(...ALL_ROLES)
  @CheckPolicy('read')
  @ApiOperation({
    summary: 'Get one order',
    description:
      'Refused with 404 rather than 403 when the caller cannot read the order, to avoid id enumeration.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'Order id.' })
  @ApiOkResponse({ type: OrderDto })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Order does not exist, or the caller cannot see it.',
  })
  @Get(':id')
  get(@Req() req: PolicyRequest): Order {
    return req.order;
  }

  @Roles('customer')
  @CheckPolicy('cancel')
  @ApiOperation({ summary: 'Cancel an order (customer, while PENDING)' })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'Order id.' })
  @ApiOkResponse({ type: OrderDto, description: 'Order cancelled.' })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Order is no longer PENDING, or caller is not the customer.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Order does not exist, or the caller cannot see it.',
  })
  @Post(':id/cancel')
  cancel(@Req() req: PolicyRequest): Promise<Order> {
    return this.orders.setStatus(req.order, 'CANCELLED');
  }

  @Roles('courier', 'restaurant', 'staff')
  @CheckPolicy('updateStatus')
  @ApiOperation({ summary: 'Move an order to its next status (courier, restaurant or staff)' })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'Order id.' })
  @ApiOkResponse({ type: OrderDto, description: 'Status updated.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Status is not a known order status.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'This role cannot set that status on this order.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Order does not exist, or the caller cannot see it.',
  })
  @Patch(':id/status')
  updateStatus(
    @Req() req: PolicyRequest,
    @Body() dto: UpdateStatusDto,
  ): Promise<Order> {
    return this.orders.setStatus(req.order, dto.status);
  }
}