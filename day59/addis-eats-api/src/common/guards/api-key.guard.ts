import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

export const API_KEY_HEADER = 'x-api-key';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const provided = req.header(API_KEY_HEADER);
    if (!provided) {
      throw new UnauthorizedException('Missing x-api-key header');
    }
    const expected = this.config.getOrThrow<string>('API_KEY');
    if (provided !== expected) {
      throw new ForbiddenException('Invalid API key');
    }
    return true;
  }
}
