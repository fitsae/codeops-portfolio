import { SetMetadata } from '@nestjs/common';

export const IMAGE_TARGET_KEY = 'imageTarget';
export type ImageTargetKind = 'restaurant' | 'dish';

export const ImageTarget = (kind: ImageTargetKind) =>
  SetMetadata(IMAGE_TARGET_KEY, kind);
