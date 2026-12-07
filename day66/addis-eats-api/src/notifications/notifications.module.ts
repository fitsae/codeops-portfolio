import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { CatalogModule } from '../catalog/catalog.module';
import { BrokenMailerService } from '../mail/broken-mailer.service';
import { ConsoleMailerService } from '../mail/console-mailer.service';
import { MailOutbox } from '../mail/mail-outbox';
import { MAILER, type MailerService } from '../mail/mailer.interface';
import { DevMailController } from './dev-mail.controller';
import { APP_URL, NotificationsService } from './notifications.service';

@Module({
  imports: [AuthModule, CatalogModule],
  controllers: [DevMailController],
  providers: [
    NotificationsService,
    MailOutbox,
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
