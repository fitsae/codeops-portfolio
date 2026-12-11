import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { loadPrompt, PROMPT_TEXT } from './prompt.loader';
import { TriageService } from './triage.service';

@Module({
  imports: [AiModule],
  providers: [TriageService, { provide: PROMPT_TEXT, useFactory: loadPrompt }],
  exports: [TriageService],
})
export class TriageModule {}
