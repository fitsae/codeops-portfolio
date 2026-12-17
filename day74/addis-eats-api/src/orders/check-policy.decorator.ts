import { SetMetadata } from '@nestjs/common';
import type { OrderAction } from './order.policy';

export const POLICY_ACTION_KEY = 'policyAction';
export const CheckPolicy = (action: OrderAction) =>
  SetMetadata(POLICY_ACTION_KEY, action);
