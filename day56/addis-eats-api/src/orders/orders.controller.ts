import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { Page } from '../common/pagination/page';
import { OrdersService } from './orders.service';
import { FindOrdersQuery } from './dto/find-orders-query.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { Order } from './order.types';

@Controller('api/orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  // ─────────────────────────────────────────────────────────────
  // COLLECTION — returns Page<Order>
  // ─────────────────────────────────────────────────────────────

  @Get()
  findAll(@Query() query: FindOrdersQuery): Promise<Page<Order>> {
    return Promise.resolve(this.orders.findAll(query));
  }

  // ─────────────────────────────────────────────────────────────
  // STATIC ROUTE — MUST come before /:id
  //
  // If this method were declared after findOne(), Nest would match
  // /api/orders/pending against :id="pending" and return 404.
  // Position is not a style choice; it is the routing.
  // ─────────────────────────────────────────────────────────────

  @Get('pending')
  findPending(@Query() query: FindOrdersQuery): Promise<Page<Order>> {
    return Promise.resolve(this.orders.findPending(query));
  }

  // ─────────────────────────────────────────────────────────────
  // DYNAMIC ROUTE — after every static route on the same base
  // ─────────────────────────────────────────────────────────────

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Order> {
    return Promise.resolve(this.orders.findOne(id));
  }

  // ─────────────────────────────────────────────────────────────
  // MUTATIONS
  // ─────────────────────────────────────────────────────────────

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
  ): Promise<Order> {
    return Promise.resolve(this.orders.updateStatus(id, dto));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    this.orders.remove(id);
    return Promise.resolve();
  }
}
