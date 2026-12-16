import { Controller, Get, NotFoundException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';
import { config } from '../config/config';
import { maskEmail } from '../mail/format';
import { MailOutbox } from '../mail/mail-outbox';

@ApiTags('dev')
@Controller('dev/mails')
export class DevMailController {
  constructor(private readonly outbox: MailOutbox) {}

  // Development only. Lists console-mailed messages with addresses masked.
  @Public()
  @ApiOperation({ summary: 'List console-mailed messages (development only)' })
  @ApiResponse({ status: 200, description: 'Messages, oldest first' })
  @ApiResponse({
    status: 404,
    description: 'Not available outside development',
  })
  @Get()
  list() {
    if (config.NODE_ENV !== 'development') {
      throw new NotFoundException();
    }
    return this.outbox.all().map((m) => ({
      to: maskEmail(m.to),
      subject: m.subject,
      html: m.html,
      text: m.text,
      idempotencyKey: m.idempotencyKey,
    }));
  }
}
