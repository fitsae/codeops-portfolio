export interface User {
  id: string;
  email: string;
  passwordHash: string;
  roles: string[];
  restaurantId?: number;
  refreshHash: string | null;
}
