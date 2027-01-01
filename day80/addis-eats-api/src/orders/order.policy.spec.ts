import { AuthUser } from '../auth/jwt.strategy';
import { Order } from './order';
import { OrderPolicy } from './order.policy';

describe('OrderPolicy', () => {
  const policy = new OrderPolicy();

  const order: Order = {
    id: 1,
    customerId: 'u-1',
    restaurantId: 1,
    courierId: 'u-3',
    status: 'PENDING',
    totalSantim: 450,
  };

  const customer: AuthUser = { id: 'u-1', roles: ['customer'] };
  const stranger: AuthUser = { id: 'u-9', roles: ['customer'] };
  const courier: AuthUser = { id: 'u-3', roles: ['courier'] };
  const restaurant: AuthUser = {
    id: 'u-4',
    roles: ['restaurant'],
    restaurantId: 1,
  };
  const otherRestaurant: AuthUser = {
    id: 'u-6',
    roles: ['restaurant'],
    restaurantId: 2,
  };
  const staff: AuthUser = { id: 'u-5', roles: ['staff'] };

  it('lets the customer who placed the order read it', () => {
    expect(policy.can(customer, order, 'read')).toBe(true);
  });

  it("refuses a stranger customer the read of someone else's order", () => {
    expect(policy.can(stranger, order, 'read')).toBe(false);
  });

  it('refuses the customer a cancel once the order is no longer PENDING', () => {
    const preparing = { ...order, status: 'PREPARING' as const };
    expect(policy.can(customer, preparing, 'cancel')).toBe(false);
  });

  it('refuses a courier the status PREPARING, which only the restaurant may set', () => {
    expect(policy.can(courier, order, 'updateStatus', 'PREPARING')).toBe(false);
  });

  it("refuses a restaurant from another location the read of this restaurant's order", () => {
    expect(policy.can(otherRestaurant, order, 'read')).toBe(false);
  });

  it('lets staff set any status on any order', () => {
    expect(policy.can(staff, order, 'updateStatus', 'DELIVERED')).toBe(true);
  });
});
