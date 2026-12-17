import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { DishesModule } from '../dishes/dishes.module';
import { RestaurantsController } from './restaurants.controller';
import { RestaurantsService } from './restaurants.service';

@Module({
  imports: [CatalogModule, DishesModule],
  controllers: [RestaurantsController],
  providers: [RestaurantsService],
})
export class RestaurantsModule {}
