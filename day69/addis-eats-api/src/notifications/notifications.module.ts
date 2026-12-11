import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { CatalogModule } from '../catalog/catalog.module';
import { BrokenMailerService } from '../mail/broken-mailer.service';
import { ConsoleMailerService } from '../mail/console-mailer.service';
import { MailOutbox } from '../mail/mail-outbox';
import { MAILER, type MailerService } from '../mail/mailer.interface';
import { NOTIFICATIONS_QUEUE, RETRY_OPTIONS } from '../queue/queue.names';
import { DevMailController } from './dev-mail.controller';
import { APP_URL } from './notification.tokens';
import { NotificationsProcessor } from './notifications.processor';
import { NotificationsService } from './notifications.service';
import { MARK_STORE, RedisSendMarkStore } from './send-mark.store';

@Module({
  imports: [
    AuthModule,
    CatalogModule,
    BullModule.registerQueue({
      name: NOTIFICATIONS_QUEUE,
      defaultJobOptions: RETRY_OPTIONS,
    }),
  ],
  controllers: [DevMailController],
  providers: [
    NotificationsService,
    NotificationsProcessor,
    MailOutbox,
    RedisSendMarkStore,
    { provide: MARK_STORE, useExisting: RedisSendMarkStore },
    {
      provide: APP_URL,
      inject: [ConfigService],
      useFactory: (config: ConfigService): string =>
        config.getOrThrow<string>('APP_URL'),
    },
    {
      provide: MAILER,
      inject: [ConfigService, MailOutbox],
      useFactory: (config: ConfigService, outbox: MailOutbox): MailerService =>
        config.get<string>('MAILER') === 'broken'
          ? new BrokenMailerService()
          : new ConsoleMailerService(outbox),
    },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
