import { Module } from '@nestjs/common';
import { CatalogRepository } from '../catalog/catalog.repository';
import { LocalStorageService } from '../storage/local-storage.service';
import { STORAGE } from '../storage/storage.interface';
import { ImageProcessor } from './image-processor';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';

@Module({
  controllers: [ImagesController],
  providers: [
    ImagesService,
    ImageProcessor,
    CatalogRepository,
    LocalStorageService,
    { provide: STORAGE, useExisting: LocalStorageService },
  ],
})
export class ImagesModule {}
