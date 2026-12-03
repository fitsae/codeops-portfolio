import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { Page } from '../common/pagination/page';
import { OrdersService } from './orders.service';
import { FindOrdersQuery } from './dto/find-orders-query.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Order } from './order.types';

/**
 * All routes here are served under /api/v1/orders because main.ts
 * enables URI versioning with defaultVersion "1".
 */
@Controller('api/orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  findAll(
    @Query() query: FindOrdersQuery,
  ): Promise<Page<Record<string, unknown>>> {
    return Promise.resolve(this.orders.findAll(query));
  }

  // Must stay above findOne() — /api/orders/pending is static, /:id is dynamic
  @Get('pending')
  findPending(
    @Query() query: FindOrdersQuery,
  ): Promise<Page<Record<string, unknown>>> {
    return Promise.resolve(this.orders.findPending(query));
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Order> {
    return Promise.resolve(this.orders.findOne(id));
  }

  /**
   * POST — 201 Created with a Location header pointing at the new
   * resource. The Location is the canonical URL a client would GET to
   * retrieve the order.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body() dto: import('./dto/create-order.dto').CreateOrderDto,
    @Res({ passthrough: true }) res: Response,
    @Query('__forceError') forceError?: string,
  ): Promise<Order> {
    const order = this.orders.create(dto, forceError);
    res.header('Location', `/api/v1/orders/${order.id}`);
    return Promise.resolve(order);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
  ): Promise<Order> {
    return Promise.resolve(this.orders.updateStatus(id, dto));
  }

  /**
   * DELETE — 204 No Content, idempotent.
   * The service silently succeeds when the order is already gone, so
   * both the first and second call return 204.
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    this.orders.remove(id);
    return Promise.resolve();
  }
}
