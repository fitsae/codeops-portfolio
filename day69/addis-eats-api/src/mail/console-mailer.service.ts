import { Injectable } from '@nestjs/common';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { MailOutbox } from './mail-outbox';
import type { MailMessage, MailerService } from './mailer.interface';

@Injectable()
export class ConsoleMailerService implements MailerService {
  private readonly dir = path.resolve(process.cwd(), 'tmp', 'mail');

  constructor(private readonly outbox: MailOutbox) {}

  async send(message: MailMessage): Promise<void> {
    await fs.mkdir(this.dir, { recursive: true });
    const base = `${message.idempotencyKey.replace(/[^a-z0-9-]/gi, '_')}-${Date.now()}`;
    await fs.writeFile(path.join(this.dir, `${base}.html`), message.html);
    await fs.writeFile(path.join(this.dir, `${base}.txt`), message.text);
    this.outbox.add(message);
  }
}
