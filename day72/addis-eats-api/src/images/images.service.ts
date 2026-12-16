import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AuthUser } from '../auth/jwt.strategy';
import {
  CatalogRepository,
  type ImageTarget,
  type TargetKind,
} from '../catalog/catalog.repository';
import {
  KEY_PATTERN,
  STORAGE,
  type StorageService,
} from '../storage/storage.interface';
import { detectImageType } from './image-detect';
import { ImageProcessor } from './image-processor';

@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name);

  constructor(
    private readonly catalog: CatalogRepository,
    private readonly processor: ImageProcessor,
    @Inject(STORAGE) private readonly storage: StorageService,
  ) {}

  async upload(kind: TargetKind, id: number, user: AuthUser, input: Buffer) {
    // 1. Content check. The mimetype the client sent was already checked; this one reads the bytes.
    if (detectImageType(input) === null) {
      throw new UnprocessableEntityException(
        'File content is not a JPEG, PNG or WebP image',
      );
    }

    // 2. Existence, then the policy. Restaurants are public, so a wrong owner gets 403.
    const target = this.catalog.find(kind, id);
    if (!target) {
      throw new NotFoundException(`${kind} not found`);
    }
    if (!this.canManage(user, target)) {
      throw new ForbiddenException(
        'You can only change images for your own restaurant',
      );
    }

    // 3. Process, then store under fresh UUID keys. The client's filename is never used.
    const { main, thumb } = await this.processor.process(input);
    const imageKey = `${randomUUID()}.webp`;
    const thumbKey = `${randomUUID()}.webp`;
    if (!KEY_PATTERN.test(imageKey) || !KEY_PATTERN.test(thumbKey)) {
      throw new Error('Generated key failed the pattern check');
    }
    await this.storage.put(imageKey, main);
    await this.storage.put(thumbKey, thumb);

    // 4. Write the record. If that fails, the new files must not be left behind.
    let previous: { imageKey?: string; thumbKey?: string };
    try {
      previous = await this.catalog.setImages(kind, id, { imageKey, thumbKey });
    } catch (err) {
      await this.removeFiles([imageKey, thumbKey]);
      throw err;
    }

    // 5. The record now points at the new pair, so the old pair can go.
    await this.removeFiles([previous.imageKey, previous.thumbKey]);
    return { imageKey, thumbKey };
  }

  private canManage(user: AuthUser, target: ImageTarget): boolean {
    if (user.roles.includes('staff')) {
      return true;
    }
    return (
      user.roles.includes('restaurant') &&
      user.restaurantId === target.restaurantId
    );
  }

  // Cleanup failures are logged, not thrown, so they cannot turn a successful upload into an error.
  private async removeFiles(keys: Array<string | undefined>): Promise<void> {
    for (const key of keys) {
      if (!key) continue;
      try {
        await this.storage.delete(key);
      } catch (err) {
        this.logger.warn(`Could not delete stored file ${key}: ${String(err)}`);
      }
    }
  }
}
