export interface SeedUser {
  id: string;
  email: string;
  password: string;
  roles: string[];
  restaurantId?: number;
}

export function seedUsers(): SeedUser[] {
  const password = process.env.SEED_PASSWORD;
  if (!password) {
    throw new Error('SEED_PASSWORD is not set');
  }
  return [
    { id: 'u-1', email: 'abebe@addiseats.test', password, roles: ['customer'] },
    { id: 'u-2', email: 'sara@addiseats.test', password, roles: ['customer'] },
    { id: 'u-3', email: 'dawit@addiseats.test', password, roles: ['courier'] },
    {
      id: 'u-4',
      email: 'hanna@addiseats.test',
      password,
      roles: ['restaurant'],
      restaurantId: 1,
    },
    { id: 'u-5', email: 'selam@addiseats.test', password, roles: ['staff'] },
    { id: 'u-6', email: 'almaz@addiseats.test', password, roles: ['customer'] },
  ];
}
