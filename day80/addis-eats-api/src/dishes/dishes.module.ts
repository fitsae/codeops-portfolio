import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { DishPolicy } from './dish.policy';
import { DishesController } from './dishes.controller';
import { DISH_REPOSITORY } from './dishes.repository';
import { DishesService } from './dishes.service';
import { PrismaDishRepository } from './prisma-dish.repository';

@Module({
  imports: [CatalogModule],
  controllers: [DishesController],
  providers: [
    DishesService,
    DishPolicy,
    PrismaDishRepository,
    { provide: DISH_REPOSITORY, useExisting: PrismaDishRepository },
  ],
  exports: [DishesService],
})
export class DishesModule {}