import { Injectable } from '@nestjs/common';
import type { AiReply, AiRequest, AiService } from './ai.interface';

// Keyword rules, in priority order. English and Amharic words. No network, no key.
const RULES: Array<[string, string[]]> = [
  [
    'billing',
    ['charge', 'refund', 'payment', 'paid', 'money', 'deduct', 'ክፍያ', 'ገንዘ'],
  ],
  ['delivery', ['late', 'delivery', 'rider', 'courier', 'arriv', 'አልደረሰ']],
  ['food_quality', ['cold', 'stale', 'taste', 'raw', 'dirty', 'ቀዝቃዛ']],
  ['account', ['password', 'log in', 'login', 'account', 'email', 'ይለፍ ቃ']],
];

export function fakeCategory(text: string): string {
  const lower = text.toLowerCase();
  for (const [category, words] of RULES) {
    if (words.some((w) => lower.includes(w))) {
      return category;
    }
  }
  return 'other';
}

@Injectable()
export class FakeAiService implements AiService {
  async complete(request: AiRequest): Promise<AiReply> {
    const text = JSON.stringify({
      category: fakeCategory(request.user),
      confidence: 0.8,
    });
    return {
      text,
      inputTokens: Math.ceil((request.system.length + request.user.length) / 4),
      outputTokens: Math.ceil(text.length / 4),
    };
  }
}
