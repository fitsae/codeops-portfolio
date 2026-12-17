import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthUser } from '../auth/jwt.strategy';
import { Public } from '../auth/public.decorator';
import { paginate, type Page } from '../common/pagination';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateDishDto } from './dto/create-dish.dto';
import { UpdateDishDto } from './dto/update-dish.dto';
import { DishPolicy } from './dish.policy';
import type { Dish } from './dishes.repository';
import { DishesService } from './dishes.service';

@ApiTags('dishes')
@ApiBearerAuth('bearer')
@Controller('dishes')
export class DishesController {
  constructor(
    private readonly dishes: DishesService,
    private readonly policy: DishPolicy,
  ) {}

  @Public()
  @ApiOperation({
    summary: 'List dishes, optionally for one restaurant (no token needed)',
  })
  @ApiQuery({ name: 'restaurantId', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Dishes, paged' })
  @Get()
  async findAll(
    @Query('restaurantId', new ParseIntPipe({ optional: true }))
    restaurantId?: number,
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize?: number,
  ): Promise<Page<Dish>> {
    const all = await this.dishes.findAll(restaurantId);
    return paginate(all, page ?? 1, pageSize ?? 20);
  }

  @Public()
  @ApiOperation({ summary: 'Get one dish (no token needed)' })
  @ApiResponse({ status: 200, description: 'The dish' })
  @ApiResponse({ status: 404, description: 'Dish does not exist' })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Dish> {
    return this.dishes.findOne(id);
  }

  @ApiOperation({
    summary: 'Add a dish (restaurant owner for own restaurant, or staff)',
  })
  @ApiBody({ type: CreateDishDto })
  @ApiResponse({ status: 201, description: 'Dish created' })
  @ApiResponse({
    status: 400,
    description: 'Validation failed, or restaurant does not exist',
  })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @ApiResponse({
    status: 403,
    description: 'Caller is not the owner of that restaurant',
  })
  @Roles('restaurant', 'staff')
  @Post()
  create(
    @Req() req: Request & { user: AuthUser },
    @Body() dto: CreateDishDto,
  ): Promise<Dish> {
    return this.dishes.create(req.user, dto);
  }

  @ApiOperation({ summary: 'Edit a dish (own restaurant or staff)' })
  @ApiBody({ type: UpdateDishDto })
  @ApiResponse({ status: 200, description: 'Dish updated' })
  @ApiResponse({
    status: 401,
    description: 'Missing, expired or tampered access token',
  })
  @ApiResponse({
    status: 403,
    description: 'Dish belongs to another restaurant, or role not allowed',
  })
  @ApiResponse({ status: 404, description: 'Dish does not exist' })
  @Roles('restaurant', 'staff')
  @Patch(':id')
  async update(
    @Req() req: Request & { user: AuthUser },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDishDto,
  ): Promise<Dish> {
    const dish = await this.dishes.findOne(id);
    if (!this.policy.can(req.user, dish)) {
      throw new ForbiddenException(
        'You can only edit dishes of your own restaurant',
      );
    }
    return this.dishes.update(id, dto);
  }
}
