import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';
import type { RestaurantInfo } from '../catalog/catalog.repository';
import {
  DishDto,
  ErrorResponseDto,
  RestaurantDto,
} from '../common/dto/api-models.dto';
import type { Dish } from '../dishes/dishes.repository';
import { DishesService } from '../dishes/dishes.service';
import { RestaurantsService } from './restaurants.service';

@ApiTags('restaurants')
@Controller('restaurants')
export class RestaurantsController {
  constructor(
    private readonly restaurants: RestaurantsService,
    private readonly dishes: DishesService,
  ) {}

  @Public()
  @ApiOperation({ summary: 'List all restaurants (no token needed)' })
  @ApiOkResponse({
    type: RestaurantDto,
    isArray: true,
    description: 'All restaurants.',
  })
  @Get()
  findAll(): RestaurantInfo[] {
    return this.restaurants.findAll();
  }

  @Public()
  @ApiOperation({ summary: 'List dishes for one restaurant (no token needed)' })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Restaurant id.',
  })
  @ApiOkResponse({
    type: DishDto,
    isArray: true,
    description: 'Dishes for the restaurant.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Restaurant does not exist.',
  })
  @Get(':id/dishes')
  findDishes(@Param('id', ParseIntPipe) id: number): Promise<Dish[]> {
    this.restaurants.findOne(id); // throws 404 if restaurant missing
    return this.dishes.findAll(id);
  }

  @Public()
  @ApiOperation({ summary: 'Get one restaurant (no token needed)' })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Restaurant id.',
  })
  @ApiOkResponse({ type: RestaurantDto, description: 'The restaurant.' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Restaurant does not exist.',
  })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): RestaurantInfo {
    return this.restaurants.findOne(id);
  }
}
