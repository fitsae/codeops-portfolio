import { Injectable } from '@nestjs/common';
import type { MailMessage, MailerService } from './mailer.interface';

// Always fails. Used to prove the order still returns 201 when mail is down.
@Injectable()
export class BrokenMailerService implements MailerService {
  async send(_message: MailMessage): Promise<void> {
    throw new Error('SMTP connection refused');
  }
}
