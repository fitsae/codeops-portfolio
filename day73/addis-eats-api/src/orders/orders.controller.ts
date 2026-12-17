import { CreateOrderDto } from './dto/create-order.dto';
import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthUser } from '../auth/jwt.strategy';
import { CheckPolicy } from './check-policy.decorator';
import { Roles } from '../common/decorators/roles.decorator';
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
  @ApiOperation({ summary: 'Place an order (customer)' })
  @ApiResponse({
    status: 201,
    description: 'Order placed; confirmation email sent in the background',
  })
  @ApiResponse({
    status: 400,
    description:
      'Unknown restaurant or dish, or a dish from another restaurant',
  })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @ApiResponse({ status: 403, description: 'Caller is not a customer' })
  @Roles('customer')
  @Post()
  create(
    @Req() req: Request & { user: AuthUser },
    @Body() dto: CreateOrderDto,
  ): Promise<Order> {
    return this.orders.create(req.user.id, dto);
  }
  @ApiOperation({ summary: 'List the orders the caller is allowed to see' })
  @ApiResponse({ status: 200, description: 'Only orders the caller can read' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @Roles(...ALL_ROLES)
  @Get()
  list(@Req() req: Request & { user: AuthUser }): Promise<Order[]> {
    return this.orders.findVisibleTo(req.user);
  }

  @ApiOperation({ summary: 'Get one order' })
  @ApiResponse({ status: 200, description: 'The order' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @ApiResponse({
    status: 404,
    description: 'Order does not exist, or the caller cannot see it',
  })
  @Roles(...ALL_ROLES)
  @CheckPolicy('read')
  @Get(':id')
  get(@Req() req: PolicyRequest): Order {
    return req.order;
  }

  @ApiOperation({ summary: 'Cancel an order (customer, while PENDING)' })
  @ApiResponse({ status: 200, description: 'Order cancelled' })
  @ApiResponse({
    status: 403,
    description: 'Order is no longer PENDING, or caller is not the customer',
  })
  @ApiResponse({
    status: 404,
    description: 'Order does not exist, or the caller cannot see it',
  })
  @Roles('customer')
  @CheckPolicy('cancel')
  @Post(':id/cancel')
  cancel(@Req() req: PolicyRequest): Promise<Order> {
    return this.orders.setStatus(req.order, 'CANCELLED');
  }

  @ApiOperation({
    summary: 'Move an order to its next status (courier or restaurant)',
  })
  @ApiResponse({ status: 200, description: 'Status updated' })
  @ApiResponse({
    status: 400,
    description: 'Status is not a known order status',
  })
  @ApiResponse({
    status: 403,
    description: 'This role cannot set that status on this order',
  })
  @ApiResponse({
    status: 404,
    description: 'Order does not exist, or the caller cannot see it',
  })
  @Roles('courier', 'restaurant', 'staff')
  @CheckPolicy('updateStatus')
  @Patch(':id/status')
  updateStatus(
    @Req() req: PolicyRequest,
    @Body() dto: UpdateStatusDto,
  ): Promise<Order> {
    return this.orders.setStatus(req.order, dto.status);
  }
}
