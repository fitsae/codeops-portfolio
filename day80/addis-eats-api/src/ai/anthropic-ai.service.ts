import { Injectable } from '@nestjs/common';
import { config } from '../config/config';
import type { AiReply, AiRequest, AiService } from './ai.interface';

interface MessagesResponse {
  content: Array<{ type: string; text?: string }>;
  usage: { input_tokens: number; output_tokens: number };
}

// Only used when AI_API_KEY is set. Plain fetch, so no extra package is needed.
@Injectable()
export class AnthropicAiService implements AiService {
  async complete(request: AiRequest): Promise<AiReply> {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': config.AI_API_KEY ?? '',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.AI_MODEL,
        max_tokens: request.maxTokens,
        system: request.system,
        messages: [{ role: 'user', content: request.user }],
      }),
      signal: AbortSignal.timeout(request.timeoutMs),
    });
    if (!res.ok) {
      throw new Error(`provider responded ${res.status}`);
    }
    const data = (await res.json()) as MessagesResponse;
    const text = data.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('');
    return {
      text,
      inputTokens: data.usage.input_tokens,
      outputTokens: data.usage.output_tokens,
    };
  }
}
