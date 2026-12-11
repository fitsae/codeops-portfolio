import { Logger, Module } from '@nestjs/common';
import { config } from '../config/config';
import { AI_SERVICE, type AiService } from './ai.interface';
import { AnthropicAiService } from './anthropic-ai.service';
import { FakeAiService } from './fake-ai.service';

@Module({
  providers: [
    FakeAiService,
    AnthropicAiService,
    {
      provide: AI_SERVICE,
      inject: [FakeAiService, AnthropicAiService],
      useFactory: (
        fake: FakeAiService,
        real: AnthropicAiService,
      ): AiService => {
        const log = new Logger('AiModule');
        if (config.AI_API_KEY) {
          log.log('AI provider: anthropic');
          return real;
        }
        log.warn('AI provider: fake (AI_API_KEY not set)');
        return fake;
      },
    },
  ],
  exports: [AI_SERVICE],
})
export class AiModule {}
