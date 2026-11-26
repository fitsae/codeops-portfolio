export const STORAGE = 'STORAGE';

// Generated keys look like "<uuid>.webp". Nothing from the client ever becomes part of a key.
export const KEY_PATTERN = /^[0-9a-f-]{36}\.webp$/;

export interface StorageService {
  put(key: string, data: Buffer): Promise<void>;
  delete(key: string): Promise<void>;
}
