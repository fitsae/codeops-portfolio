import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthUser } from '../auth/jwt.strategy';
import { Public } from '../auth/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { DishDto, ErrorResponseDto } from '../common/dto/api-models.dto';
import { CreateDishDto } from './dto/create-dish.dto';
import { UpdateDishDto } from './dto/update-dish.dto';
import type { Dish } from './dishes.repository';
import { DishesService } from './dishes.service';

@ApiTags('dishes')
@ApiBearerAuth('bearer')
@Controller('dishes')
export class DishesController {
  constructor(private readonly dishes: DishesService) {}

  @Public()
  @ApiOperation({
    summary: 'List dishes, optionally for one restaurant (no token needed)',
  })
  @ApiQuery({
    name: 'restaurantId',
    required: false,
    type: Number,
    example: 1,
    description: 'Filter to one restaurant. Omit to list all dishes.',
  })
  @ApiOkResponse({
    type: DishDto,
    isArray: true,
    description: 'Matching dishes.',
  })
  @Get()
  findAll(
    @Query('restaurantId', new ParseIntPipe({ optional: true }))
    restaurantId?: number,
  ): Promise<Dish[]> {
    return this.dishes.findAll(restaurantId);
  }

  @Public()
  @ApiOperation({ summary: 'Get one dish (no token needed)' })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'Dish id.' })
  @ApiOkResponse({ type: DishDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Dish does not exist.',
  })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Dish> {
    return this.dishes.findOne(id);
  }

  @Roles('restaurant', 'staff')
  @ApiOperation({
    summary: 'Add a dish (restaurant owner for own restaurant, or staff)',
    description:
      'Restaurant owners can only add dishes to their own restaurant. Staff can add to any restaurant.',
  })
  @ApiCreatedResponse({ type: DishDto, description: 'Dish created.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Validation failed, or restaurant does not exist.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Caller is not the owner of that restaurant.',
  })
  @Post()
  create(
    @Req() req: Request & { user: AuthUser },
    @Body() dto: CreateDishDto,
  ): Promise<Dish> {
    return this.dishes.create(req.user, dto);
  }

  @Roles('restaurant', 'staff')
  @ApiOperation({
    summary: 'Update a dish (restaurant owner for own restaurant, or staff)',
    description:
      'The body is a partial update. Unknown fields (for example restaurantId) are rejected with 400.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'Dish id.' })
  @ApiOkResponse({ type: DishDto, description: 'Dish updated.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Validation failed.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: "Caller is not the owner of that dish's restaurant.",
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Dish does not exist.',
  })
  @Patch(':id')
  update(
    @Req() req: Request & { user: AuthUser },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDishDto,
  ): Promise<Dish> {
    return this.dishes.update(req.user, id, dto);
  }
}
