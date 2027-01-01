import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { config } from '../src/config/config';
import 'reflect-metadata';

const prisma = new PrismaClient();

const RESTAURANTS = [
  { id: 1, name: 'Habesha Kitchen' },
  { id: 2, name: 'Bole Grill' },
  { id: 3, name: 'Kirkos Cafe' },
  { id: 4, name: 'Yeka Bites' },
];

const DISHES = [
  { id: 1, restaurantId: 1, name: 'Doro Wat', priceSantim: 45000 },
  { id: 2, restaurantId: 1, name: 'Injera Platter', priceSantim: 38000 },
  { id: 3, restaurantId: 2, name: 'Tibs', priceSantim: 42000 },
  { id: 4, restaurantId: 2, name: 'Kitfo', priceSantim: 55000 },
  { id: 5, restaurantId: 3, name: 'Shiro', priceSantim: 25000 },
  { id: 6, restaurantId: 3, name: 'Fresh Juice', priceSantim: 15000 },
  { id: 7, restaurantId: 4, name: 'Sambusa', priceSantim: 12000 },
  { id: 8, restaurantId: 4, name: 'Chicken Sandwich', priceSantim: 30000 },
];

const USERS: Array<{
  id: string;
  email: string;
  roles: string[];
  restaurantId?: number;
}> = [
  { id: 'u-1', email: 'abebe@addiseats.test', roles: ['customer'] },
  { id: 'u-2', email: 'sara@addiseats.test', roles: ['customer'] },
  { id: 'u-3', email: 'dawit@addiseats.test', roles: ['courier'] },
  {
    id: 'u-4',
    email: 'hanna@addiseats.test',
    roles: ['restaurant'],
    restaurantId: 1,
  },
  { id: 'u-5', email: 'selam@addiseats.test', roles: ['staff'] },
  { id: 'u-6', email: 'almaz@addiseats.test', roles: ['customer'] },
];

const ORDERS: Array<{
  id: number;
  customerId: string;
  restaurantId: number;
  courierId: string | null;
  status: string;
  lines: Array<{ dishId: number; unitPriceSantim: number }>;
}> = [
  {
    id: 1,
    customerId: 'u-1',
    restaurantId: 1,
    courierId: null,
    status: 'PENDING',
    lines: [{ dishId: 1, unitPriceSantim: 45000 }],
  },
  {
    id: 2,
    customerId: 'u-1',
    restaurantId: 2,
    courierId: 'u-3',
    status: 'DELIVERED',
    lines: [{ dishId: 3, unitPriceSantim: 42000 }],
  },
  {
    id: 3,
    customerId: 'u-2',
    restaurantId: 1,
    courierId: null,
    status: 'PREPARING',
    lines: [{ dishId: 2, unitPriceSantim: 38000 }],
  },
  {
    id: 4,
    customerId: 'u-2',
    restaurantId: 1,
    courierId: null,
    status: 'PENDING',
    lines: [{ dishId: 1, unitPriceSantim: 45000 }],
  },
  {
    id: 5,
    customerId: 'u-2',
    restaurantId: 3,
    courierId: 'u-3',
    status: 'OUT_FOR_DELIVERY',
    lines: [{ dishId: 5, unitPriceSantim: 25000 }],
  },
  {
    id: 6,
    customerId: 'u-1',
    restaurantId: 2,
    courierId: null,
    status: 'CANCELLED',
    lines: [{ dishId: 4, unitPriceSantim: 55000 }],
  },
];

async function main(): Promise<void> {
  const hash = await argon2.hash(config.SEED_PASSWORD);

  for (const r of RESTAURANTS) {
    await prisma.restaurant.upsert({
      where: { id: r.id },
      update: { name: r.name },
      create: r,
    });
  }
  for (const d of DISHES) {
    await prisma.dish.upsert({ where: { id: d.id }, update: {}, create: d });
  }
  for (const u of USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        id: u.id,
        email: u.email,
        passwordHash: hash,
        roles: u.roles,
        restaurantId: u.restaurantId ?? null,
      },
    });
  }
  for (const o of ORDERS) {
    if (await prisma.order.findUnique({ where: { id: o.id } })) continue;
    await prisma.order.create({
      data: {
        id: o.id,
        customerId: o.customerId,
        restaurantId: o.restaurantId,
        courierId: o.courierId,
        status: o.status,
        totalSantim: o.lines.reduce((sum, l) => sum + l.unitPriceSantim, 0),
        items: {
          create: o.lines.map((l) => ({
            dishId: l.dishId,
            quantity: 1,
            unitPriceSantim: l.unitPriceSantim,
          })),
        },
      },
    });
  }

  // Explicit ids skip the sequences, so move each sequence past the seeded rows.
  await prisma.$queryRaw`SELECT setval(pg_get_serial_sequence('restaurants','id'), (SELECT MAX(id) FROM restaurants))`;
  await prisma.$queryRaw`SELECT setval(pg_get_serial_sequence('dishes','id'), (SELECT MAX(id) FROM dishes))`;
  await prisma.$queryRaw`SELECT setval(pg_get_serial_sequence('orders','id'), (SELECT MAX(id) FROM orders))`;

  console.log('seed complete');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
