import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { DishPolicy } from './dish.policy';
import { DishesController } from './dishes.controller';
import { DishesService } from './dishes.service';
import { DISH_REPOSITORY, InMemoryDishRepository } from './dishes.repository';

@Module({
  imports: [CatalogModule],
  controllers: [DishesController],
  providers: [
    DishesService,
    DishPolicy,
    InMemoryDishRepository,
    { provide: DISH_REPOSITORY, useExisting: InMemoryDishRepository },
  ],
  exports: [DishesService],
})
export class DishesModule {}
