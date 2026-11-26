export interface SeedUser {
  id: string;
  email: string;
  password: string;
  roles: string[];
}

// Read at startup, after ConfigModule has loaded .env. Passwords come from env, never from code.
export function seedUsers(): SeedUser[] {
  const password = process.env.SEED_PASSWORD;
  if (!password) {
    throw new Error('SEED_PASSWORD is not set');
  }
  return [
    { id: 'u-1', email: 'abebe@addiseats.test', password, roles: ['customer'] },
    { id: 'u-2', email: 'sara@addiseats.test', password, roles: ['customer'] },
    { id: 'u-3', email: 'staff@addiseats.test', password, roles: ['staff'] },
  ];
}
