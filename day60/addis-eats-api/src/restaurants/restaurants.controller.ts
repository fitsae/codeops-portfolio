import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { RestaurantsService } from './restaurants.service';

@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Get()
  findAll() {
    return this.restaurantsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.restaurantsService.findOne(id);
  }

  @Get(':id/dishes')
  findDishes(@Param('id', ParseIntPipe) id: number) {
    return this.restaurantsService.findDishes(id);
  }
}
