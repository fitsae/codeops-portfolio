import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestContext {
  reqId: string;
  userId?: string;
}

const storage = new AsyncLocalStorage<RequestContext>();

export function runWithRequestContext<T>(
  context: RequestContext | undefined,
  fn: () => T,
): T {
  if (!context?.reqId) return fn();
  return storage.run(context, fn);
}

export function currentReqId(): string | undefined {
  return storage.getStore()?.reqId;
}

export function currentUserId(): string | undefined {
  return storage.getStore()?.userId;
}

export function setContextUser(userId?: string): void {
  const store = storage.getStore();
  if (store) store.userId = userId;
}
