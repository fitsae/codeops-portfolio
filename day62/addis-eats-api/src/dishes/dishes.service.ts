import { Injectable, NotFoundException } from '@nestjs/common';
import { DishesRepository, Dish } from './dishes.repository';
import { CreateDishDto } from './dto/create-dish.dto';

@Injectable()
export class DishesService {
  constructor(private readonly repo: DishesRepository) {}

  findAll(): Dish[] {
    return this.repo.findAll();
  }

  findOne(id: number): Dish {
    const dish = this.repo.findById(id);
    if (!dish) {
      throw new NotFoundException(`Dish with id ${id} not found`);
    }
    return dish;
  }

  create(dto: CreateDishDto): Dish {
    return this.repo.create({
      name: dto.name,
      priceEtb: dto.priceEtb,
      category: dto.category,
      restaurantId: dto.restaurantId,
      available: dto.available ?? true,
    });
  }
}
