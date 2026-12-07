import { Module } from '@nestjs/common';
import { TriageModule } from '../triage/triage.module';
import { SupportController } from './support.controller';
import { SupportService } from './support.service';

@Module({
  imports: [TriageModule],
  controllers: [SupportController],
  providers: [SupportService],
})
export class SupportModule {}
