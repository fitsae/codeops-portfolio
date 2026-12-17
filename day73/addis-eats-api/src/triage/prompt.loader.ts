import { readFileSync } from 'node:fs';
import * as path from 'node:path';

export const PROMPT_TEXT = 'PROMPT_TEXT';

// Loaded once at startup from prompts/triage.system.md. Never a string literal in a service.
export function loadPrompt(): string {
  return readFileSync(
    path.resolve(process.cwd(), 'prompts', 'triage.system.md'),
    'utf8',
  );
}
