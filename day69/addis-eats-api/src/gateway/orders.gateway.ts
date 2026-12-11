import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import type { AuthUser } from '../auth/jwt.strategy';
import { ORDER_EVENTS, type OrderStatusChanged } from '../orders/order.events';
import { OrderPolicy } from '../orders/order.policy';
import { OrdersService } from '../orders/orders.service';
import { verifySocketToken } from './ws-auth';

// Checked when a connection arrives, so .env has already been loaded.
function corsOriginCheck(
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void,
): void {
  const allowed = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter((o) => o.length > 0);
  // No Origin header means a non-browser client (for example a Node script). Browsers always send one.
  callback(null, !origin || allowed.includes(origin));
}

@WebSocketGateway({
  namespace: '/orders',
  cors: { origin: corsOriginCheck, credentials: true },
})
export class OrdersGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(OrdersGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly orders: OrdersService,
    private readonly policy: OrderPolicy,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    const user = await verifySocketToken(this.jwt, client);
    if (!user) {
      this.logger.warn(
        `rejected socket=${client.id} reason=missing-or-invalid-token`,
      );
      client.emit('auth_error', { message: 'Missing or invalid token' });
      client.disconnect(true);
      return;
    }

    client.data.user = user;
    await client.join(`user:${user.id}`);
    if (user.roles.includes('restaurant') && user.restaurantId !== undefined) {
      await client.join(`restaurant:${user.restaurantId}`);
    }
    if (user.roles.includes('staff')) {
      await client.join('staff');
    }
    this.logger.log(
      `connected socket=${client.id} user=${user.id} roles=${user.roles.join(',')}`,
    );
  }

  handleDisconnect(client: Socket): void {
    const user = client.data.user as AuthUser | undefined;
    this.logger.log(
      `disconnected socket=${client.id} user=${user?.id ?? 'none'}`,
    );
  }

  // Joining an order room is allowed only when the policy says the caller can read it.
  // An order the caller cannot see gets the same message as one that does not exist.
  @SubscribeMessage('watchOrder')
  async watchOrder(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { orderId: number },
  ): Promise<{ ok: true; orderId: number; status: string }> {
    const user = client.data.user as AuthUser | undefined;
    if (!user) {
      throw new WsException('Not authenticated');
    }

    const id = Number(body?.orderId);
    const order = Number.isInteger(id)
      ? await this.orders.findById(id)
      : undefined;
    if (!order || !this.policy.can(user, order, 'read')) {
      this.logger.warn(
        `refused watch socket=${client.id} user=${user.id} order=${body?.orderId}`,
      );
      throw new WsException('Order not found');
    }

    await client.join(`order:${order.id}`);
    this.logger.log(
      `watching socket=${client.id} user=${user.id} order=${order.id}`,
    );
    return { ok: true, orderId: order.id, status: order.status };
  }

  // Pushes a status change to everyone allowed to see the order.
  @OnEvent(ORDER_EVENTS.STATUS_CHANGED)
  onStatusChanged(event: OrderStatusChanged): void {
    const rooms = [
      `order:${event.orderId}`,
      `user:${event.customerId}`,
      `restaurant:${event.restaurantId}`,
      'staff',
    ];
    if (event.courierId) {
      rooms.push(`user:${event.courierId}`);
    }
    this.server.to(rooms).emit('order.status_changed', event);
    this.logger.log(
      `pushed order=${event.orderId} status=${event.status} rooms=${rooms.length}`,
    );
  }
}
