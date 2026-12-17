import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { User } from './user';
import { USER_REPOSITORY, type UserRepository } from './user.repository';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface PublicUser {
  id: string;
  name?: string;
  email: string;
  roles: string[];
}

interface RefreshPayload {
  sub: string;
  type: 'refresh';
  jti: string;
}

function toPublicUser(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email, roles: user.roles };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}
  async logout(userId: string): Promise<void> {
    await this.users.setRefreshHash(userId, null);
  }

  async register(dto: RegisterDto): Promise<PublicUser> {
    const email = dto.email.toLowerCase();
    if (await this.users.findByEmail(email)) {
      throw new ConflictException('Email is already registered');
    }
    const user = await this.users.create({
      id: randomUUID(),
      name: dto.name.trim(),
      email,
      passwordHash: await argon2.hash(dto.password),
      roles: ['customer'],
      refreshHash: null,
    });
    return toPublicUser(user);
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    const user = await this.users.findByEmail(dto.email.toLowerCase());
    const valid =
      user !== undefined &&
      (await argon2.verify(user.passwordHash, dto.password));
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const invalid = () => new UnauthorizedException('Invalid refresh token');

    let payload: RefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshPayload>(refreshToken, {
        secret: this.refreshSecret(),
        algorithms: ['HS256'],
      });
    } catch {
      throw invalid();
    }
    if (payload.type !== 'refresh') {
      throw invalid();
    }

    const user = await this.users.findById(payload.sub);
    if (
      !user?.refreshHash ||
      !(await argon2.verify(user.refreshHash, refreshToken))
    ) {
      throw invalid();
    }
    return this.issueTokens(user);
  }

  private async issueTokens(user: User): Promise<TokenPair> {
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      roles: user.roles,
      restaurantId: user.restaurantId,
    });
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, type: 'refresh', jti: randomUUID() },
      { secret: this.refreshSecret(), expiresIn: this.refreshTtl() },
    );
    // Only the hash is stored. Rotating replaces it, so the old refresh token stops working.
    await this.users.setRefreshHash(user.id, await argon2.hash(refreshToken));
    return { accessToken, refreshToken };
  }

  private refreshSecret(): string {
    return this.config.getOrThrow<string>('JWT_REFRESH_SECRET');
  }

  private refreshTtl(): number {
    return Number(this.config.getOrThrow<string>('REFRESH_TTL_SECONDS'));
  }
}
