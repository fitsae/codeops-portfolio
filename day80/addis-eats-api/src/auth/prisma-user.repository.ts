import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { User } from './user';
import type { UserRepository } from './user.repository';

interface UserRow {
  id: string;
  name: string | null;
  email: string;
  passwordHash: string;
  refreshHash: string | null;
  roles: string[];
  restaurantId: number | null;
}

function toDomain(r: UserRow): User {
  return {
    id: r.id,
    name: r.name ?? undefined,
    email: r.email,
    passwordHash: r.passwordHash,
    refreshHash: r.refreshHash,
    roles: r.roles,
    restaurantId: r.restaurantId ?? undefined,
  };
}

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<User | undefined> {
    const row = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    return row ? toDomain(row) : undefined;
  }

  async findById(id: string): Promise<User | undefined> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toDomain(row) : undefined;
  }

  async create(user: User): Promise<User> {
    const row = await this.prisma.user.create({
      data: {
        id: user.id,
        name: user.name ?? null,
        email: user.email.toLowerCase(),
        passwordHash: user.passwordHash,
        roles: user.roles,
        restaurantId: user.restaurantId ?? null,
        refreshHash: user.refreshHash,
      },
    });
    return toDomain(row);
  }

  async setRefreshHash(id: string, refreshHash: string | null): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { refreshHash } });
  }
}