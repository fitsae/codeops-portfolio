import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { AuthUser } from '../../auth/jwt.strategy';
import { CatalogRepository } from '../../catalog/catalog.repository';
import {
  IMAGE_TARGET_KEY,
  type ImageTargetKind,
} from '../image-target.decorator';

@Injectable()
export class ImageTargetGuard implements CanActivate {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const kind = this.reflector.getAllAndOverride<ImageTargetKind | undefined>(
      IMAGE_TARGET_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!kind) {
      return true; // route not annotated — nothing to check
    }

    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      throw new NotFoundException(`${kind} not found`);
    }

    const target = this.catalog.find(kind, id);
    if (!target) {
      throw new NotFoundException(`${kind} not found`);
    }

    const user = req.user;
    if (!user) {
      // JWT guard should already have rejected; defensive only.
      return false;
    }
    const isStaff = user.roles.includes('staff');
    if (!isStaff && user.restaurantId !== target.restaurantId) {
      throw new ForbiddenException(
        'You can only change images for your own restaurant',
      );
    }
    return true;
  }
}
