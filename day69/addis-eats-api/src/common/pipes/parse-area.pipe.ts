import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

export const AREAS = ['bole', 'kirkos', 'yeka', 'arada'] as const;
export type Area = (typeof AREAS)[number];

@Injectable()
export class ParseAreaPipe implements PipeTransform<unknown, Area> {
  transform(value: unknown, _metadata: ArgumentMetadata): Area {
    const normalized =
      typeof value === 'string' ? value.trim().toLowerCase() : '';
    if (!(AREAS as readonly string[]).includes(normalized)) {
      throw new BadRequestException(`area must be one of: ${AREAS.join(', ')}`);
    }
    return normalized as Area;
  }
}
