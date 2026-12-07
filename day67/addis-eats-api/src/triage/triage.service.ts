import { Inject, Injectable, Logger } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AI_SERVICE, type AiService } from '../ai/ai.interface';
import { PROMPT_TEXT } from './prompt.loader';
import { TriageResultDto, type Category } from './triage-result.dto';

export interface Verdict {
  status: 'classified' | 'fallback';
  category: Category;
  confidence: number;
  reason?: string;
}

export interface TriageOutcome extends Verdict {
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
}

class TimeoutError extends Error {}

const PHONE = /(\+251|0)9\d{8}/g;

function fallback(reason: string): Verdict {
  return { status: 'fallback', category: 'other', confidence: 0, reason };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError('timeout')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

@Injectable()
export class TriageService {
  private readonly logger = new Logger(TriageService.name);

  constructor(
    @Inject(AI_SERVICE) private readonly ai: AiService,
    @Inject(PROMPT_TEXT) private readonly prompt: string,
  ) {}

  // Never throws. Every failure path returns the fallback.
  async classify(message: string): Promise<TriageOutcome> {
    const started = Date.now();
    const timeoutMs = Number(process.env.AI_TIMEOUT_MS ?? 8000);
    const maxTokens = Number(process.env.AI_MAX_TOKENS ?? 200);
    // Only the message text is sent, with phone numbers masked. Name and phone are never passed in.
    const userText = message.replace(PHONE, '[phone]');

    let verdict: Verdict;
    let inputTokens = 0;
    let outputTokens = 0;
    try {
      const reply = await withTimeout(
        this.ai.complete({
          system: this.prompt,
          user: userText,
          maxTokens,
          timeoutMs,
        }),
        timeoutMs,
      );
      inputTokens = reply.inputTokens;
      outputTokens = reply.outputTokens;
      verdict = await this.parse(reply.text);
    } catch (err) {
      verdict = fallback(
        err instanceof TimeoutError ? 'timeout' : 'provider_error',
      );
    }

    const latencyMs = Date.now() - started;
    this.logger.log(
      `triage status=${verdict.status} reason=${verdict.reason ?? 'none'} category=${verdict.category} ` +
        `latency=${latencyMs}ms input_tokens=${inputTokens} output_tokens=${outputTokens}`,
    );
    return { ...verdict, latencyMs, inputTokens, outputTokens };
  }

  private async parse(text: string): Promise<Verdict> {
    let data: unknown;
    try {
      data = JSON.parse(text.trim());
    } catch {
      return fallback('not_json');
    }
    const dto = plainToInstance(TriageResultDto, data);
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    if (errors.length > 0) {
      return fallback('invalid_output'); // invented category, or extra fields
    }
    return {
      status: 'classified',
      category: dto.category,
      confidence: dto.confidence,
    };
  }
}
