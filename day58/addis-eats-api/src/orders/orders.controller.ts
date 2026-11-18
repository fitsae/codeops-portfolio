import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from './order-status.enum';

@Controller('api/orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(
    @Body() dto: CreateOrderDto,
    @Query('__forceError') forceError?: string,
  ) {
    return this.orders.create(dto, forceError);
  }

  @Get()
  findAll() {
    return this.orders.findAll();
  }

  @Patch(':id/status')
  transition(@Param('id') id: string, @Body('status') status: OrderStatus) {
    return this.orders.transition(id, status);
  }
}
