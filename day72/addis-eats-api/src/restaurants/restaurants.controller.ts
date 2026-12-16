import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';
import type { RestaurantInfo } from '../catalog/catalog.repository';
import { RestaurantsService } from './restaurants.service';

@ApiTags('restaurants')
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurants: RestaurantsService) {}

  @Public()
  @ApiOperation({ summary: 'List all restaurants (no token needed)' })
  @ApiResponse({ status: 200, description: 'All restaurants' })
  @Get()
  findAll(): RestaurantInfo[] {
    return this.restaurants.findAll();
  }

  @Public()
  @ApiOperation({ summary: 'Get one restaurant (no token needed)' })
  @ApiResponse({ status: 200, description: 'The restaurant' })
  @ApiResponse({ status: 404, description: 'Restaurant does not exist' })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): RestaurantInfo {
    return this.restaurants.findOne(id);
  }
}
