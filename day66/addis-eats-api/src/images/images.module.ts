import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { LocalStorageService } from '../storage/local-storage.service';
import { STORAGE } from '../storage/storage.interface';
import { ImageProcessor } from './image-processor';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';

@Module({
  imports: [CatalogModule],
  controllers: [ImagesController],
  providers: [
    ImagesService,
    ImageProcessor,
    LocalStorageService,
    { provide: STORAGE, useExisting: LocalStorageService },
  ],
})
export class ImagesModule {}
