import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/jwt.strategy';
import { CatalogRepository } from '../catalog/catalog.repository';
import { CreateDishDto } from './dto/create-dish.dto';
import { UpdateDishDto } from './dto/update-dish.dto';
import {
  DISH_REPOSITORY,
  type Dish,
  type DishRepository,
} from './dishes.repository';

@Injectable()
export class DishesService {
  constructor(
    @Inject(DISH_REPOSITORY) private readonly repo: DishRepository,
    private readonly catalog: CatalogRepository,
  ) {}

  async findAll(restaurantId?: number): Promise<Dish[]> {
    const all = await this.repo.findAll();
    return restaurantId === undefined
      ? all
      : all.filter((d) => d.restaurantId === restaurantId);
  }

  async findOne(id: number): Promise<Dish> {
    const dish = await this.repo.findById(id);
    if (!dish) {
      throw new NotFoundException(`Dish ${id} not found`);
    }
    return dish;
  }

  async create(user: AuthUser, dto: CreateDishDto): Promise<Dish> {
    if (!this.catalog.restaurant(dto.restaurantId)) {
      throw new BadRequestException(
        `restaurant ${dto.restaurantId} does not exist`,
      );
    }
    const isStaff = user.roles.includes('staff');
    if (!isStaff && user.restaurantId !== dto.restaurantId) {
      throw new ForbiddenException(
        'You can only add dishes to your own restaurant',
      );
    }
    return this.repo.create({
      restaurantId: dto.restaurantId,
      name: dto.name,
      priceSantim: dto.priceSantim,
    });
  }

  async update(user: AuthUser, id: number, dto: UpdateDishDto): Promise<Dish> {
    const dish = await this.repo.findById(id);
    if (!dish) {
      throw new NotFoundException(`Dish ${id} not found`);
    }
    const isStaff = user.roles.includes('staff');
    if (!isStaff && user.restaurantId !== dish.restaurantId) {
      throw new ForbiddenException(
        'You can only edit dishes for your own restaurant',
      );
    }
    const updated = await this.repo.update(id, dto);
    if (!updated) {
      throw new NotFoundException(`Dish ${id} not found`);
    }
    return updated;
  }
}
