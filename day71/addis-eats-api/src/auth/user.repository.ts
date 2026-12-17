import { Injectable, OnModuleInit } from '@nestjs/common';
import * as argon2 from 'argon2';
import { User } from './user';
import { seedUsers } from './users.seed';

export const USER_REPOSITORY = 'USER_REPOSITORY';

export interface UserRepository {
  findByEmail(email: string): Promise<User | undefined>;
  findById(id: string): Promise<User | undefined>;
  create(user: User): Promise<User>;
  setRefreshHash(id: string, refreshHash: string | null): Promise<void>;
}

@Injectable()
export class InMemoryUserRepository implements UserRepository, OnModuleInit {
  private readonly users = new Map<string, User>();

  async onModuleInit(): Promise<void> {
    for (const seed of seedUsers()) {
      await this.create({
        id: seed.id,
        email: seed.email.toLowerCase(),
        passwordHash: await argon2.hash(seed.password),
        roles: seed.roles,
        restaurantId: seed.restaurantId,
        refreshHash: null,
      });
    }
  }

  async findByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.email === email);
  }

  async findById(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async create(user: User): Promise<User> {
    this.users.set(user.id, user);
    return user;
  }

  async setRefreshHash(id: string, refreshHash: string | null): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.refreshHash = refreshHash;
    }
  }
}
