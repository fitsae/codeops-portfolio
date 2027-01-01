import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { AuthUser } from '../auth/jwt.strategy';
import { POLICY_ACTION_KEY } from './check-policy.decorator';
import { Order, OrderStatus } from './order';
import { OrderAction, OrderPolicy } from './order.policy';
import { OrdersService } from './orders.service';

type PolicyRequest = Request & { user: AuthUser; order?: Order };

@Injectable()
export class OrderPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly orders: OrdersService,
    private readonly policy: OrderPolicy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const action = this.reflector.getAllAndOverride<OrderAction | undefined>(
      POLICY_ACTION_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!action) {
      return true;
    }

    const req = context.switchToHttp().getRequest<PolicyRequest>();
    const id = Number(req.params.id);
    const order = Number.isInteger(id)
      ? await this.orders.findById(id)
      : undefined;

    // The caller cannot see the order, so it does not exist for them: 404, not 403.
    if (!order || !this.policy.can(req.user, order, 'read')) {
      throw new NotFoundException('Order not found');
    }

    if (action !== 'read') {
      const next =
        action === 'updateStatus'
          ? (req.body as { status?: OrderStatus } | undefined)?.status
          : undefined;
      if (!this.policy.can(req.user, order, action, next)) {
        throw new ForbiddenException(
          'This role cannot perform that action on this order',
        );
      }
    }

    // Loaded once here; the handler reads it from the request.
    req.order = order;
    return true;
  }
}
