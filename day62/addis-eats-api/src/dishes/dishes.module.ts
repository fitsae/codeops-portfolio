import { Module } from '@nestjs/common';
import { DishesController } from './dishes.controller';
import { DishesService } from './dishes.service';
import { DishesRepository } from './dishes.repository';

@Module({
  controllers: [DishesController],
  providers: [DishesService, DishesRepository],
  exports: [DishesService],
})
export class DishesModule {}
