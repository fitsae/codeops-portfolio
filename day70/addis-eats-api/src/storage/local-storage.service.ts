import { Injectable, OnModuleInit } from '@nestjs/common';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { KEY_PATTERN, type StorageService } from './storage.interface';

@Injectable()
export class LocalStorageService implements StorageService, OnModuleInit {
  private readonly root = path.resolve(process.cwd(), 'uploads');

  async onModuleInit(): Promise<void> {
    await fs.mkdir(this.root, { recursive: true });
  }

  async put(key: string, data: Buffer): Promise<void> {
    // flag 'wx' refuses to overwrite an existing file.
    await fs.writeFile(this.resolveSafe(key), data, { flag: 'wx' });
  }

  async delete(key: string): Promise<void> {
    await fs.rm(this.resolveSafe(key), { force: true });
  }

  // Path-escape assertion: the key must match the pattern, and the resolved path must stay inside root.
  private resolveSafe(key: string): string {
    if (!KEY_PATTERN.test(key)) {
      throw new Error(`Invalid storage key: ${key}`);
    }
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) {
      throw new Error('Resolved path escapes the storage root');
    }
    return full;
  }
}
