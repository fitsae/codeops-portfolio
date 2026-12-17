import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

export interface AccessPayload {
  sub: string;
  roles: string[];
  restaurantId?: number;
}

export interface AuthUser {
  id: string;
  roles: string[];
  restaurantId?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      algorithms: ['HS256'],
    });
  }

  validate(payload: AccessPayload): AuthUser {
    return {
      id: payload.sub,
      roles: payload.roles,
      restaurantId: payload.restaurantId,
    };
  }
}
