import type { JwtService } from '@nestjs/jwt';
import type { Socket } from 'socket.io';
import type { AuthUser } from '../auth/jwt.strategy';

interface AccessClaims {
  sub: string;
  roles: string[];
  restaurantId?: number;
}

// Accepts the token in handshake auth (browser clients) or an Authorization header (Node clients).
// Returns null for a missing, expired, or tampered token.
export async function verifySocketToken(
  jwt: JwtService,
  client: Socket,
): Promise<AuthUser | null> {
  const header = client.handshake.headers.authorization;
  const fromAuth = client.handshake.auth?.token as string | undefined;
  const token =
    fromAuth ?? (header?.startsWith('Bearer ') ? header.slice(7) : undefined);
  if (!token) {
    return null;
  }
  try {
    const claims = await jwt.verifyAsync<AccessClaims>(token, {
      algorithms: ['HS256'],
    });
    return {
      id: claims.sub,
      roles: claims.roles,
      restaurantId: claims.restaurantId,
    };
  } catch {
    return null;
  }
}
