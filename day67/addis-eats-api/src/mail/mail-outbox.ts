import { Injectable } from '@nestjs/common';
import type { MailMessage } from './mailer.interface';

// Keeps copies of console-mailed messages so the development endpoint can list them. In memory only.
@Injectable()
export class MailOutbox {
  private readonly messages: MailMessage[] = [];

  add(message: MailMessage): void {
    this.messages.push(message);
  }

  all(): MailMessage[] {
    return [...this.messages];
  }
}
