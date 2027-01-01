import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Dish, DishRepository } from './dishes.repository';

interface DishRow {
  id: number;
  restaurantId: number;
  name: string;
  priceSantim: number;
  available: boolean;
}

const toDomain = (r: DishRow): Dish => ({
  id: r.id,
  restaurantId: r.restaurantId,
  name: r.name,
  priceSantim: r.priceSantim,
});

@Injectable()
export class PrismaDishRepository implements DishRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Dish[]> {
    const rows = await this.prisma.dish.findMany({ orderBy: { id: 'asc' } });
    return rows.map(toDomain);
  }

  async findById(id: number): Promise<Dish | undefined> {
    const row = await this.prisma.dish.findUnique({ where: { id } });
    return row ? toDomain(row) : undefined;
  }

  async create(input: Omit<Dish, 'id'>): Promise<Dish> {
    const row = await this.prisma.dish.create({
      data: {
        restaurantId: input.restaurantId,
        name: input.name,
        priceSantim: input.priceSantim,
      },
    });
    return toDomain(row);
  }

  async update(
    id: number,
    patch: Partial<Pick<Dish, 'name' | 'priceSantim'>>,
  ): Promise<Dish | undefined> {
    try {
      const row = await this.prisma.dish.update({
        where: { id },
        data: {
          ...(patch.name !== undefined ? { name: patch.name } : {}),
          ...(patch.priceSantim !== undefined
            ? { priceSantim: patch.priceSantim }
            : {}),
        },
      });
      return toDomain(row);
    } catch (e: unknown) {
      if (
        typeof e === 'object' &&
        e !== null &&
        (e as { code?: string }).code === 'P2025'
      ) {
        return undefined;
      }
      throw e;
    }
  }
}
