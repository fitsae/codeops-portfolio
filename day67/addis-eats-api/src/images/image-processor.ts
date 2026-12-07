import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import sharp from 'sharp';

@Injectable()
export class ImageProcessor {
  async process(input: Buffer): Promise<{ main: Buffer; thumb: Buffer }> {
    try {
      // rotate() applies the EXIF orientation. sharp drops metadata (EXIF, GPS) from the output
      // unless withMetadata() is called, so no GPS or camera data is stored.
      const base = sharp(input, { failOn: 'error' }).rotate();
      const main = await base
        .clone()
        .resize(1200, 800, { fit: 'cover' })
        .webp({ quality: 82 })
        .toBuffer();
      const thumb = await base
        .clone()
        .resize(320, 240, { fit: 'cover' })
        .webp({ quality: 75 })
        .toBuffer();
      return { main, thumb };
    } catch {
      throw new UnprocessableEntityException('Image could not be decoded');
    }
  }
}
