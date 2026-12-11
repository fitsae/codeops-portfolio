export interface User {
  id: string;
  name?: string;
  email: string;
  passwordHash: string;
  roles: string[];
  restaurantId?: number;
  refreshHash: string | null;
}
