export const AI_SERVICE = 'AI_SERVICE';

export interface AiRequest {
  system: string;
  user: string;
  maxTokens: number;
  timeoutMs: number;
}

export interface AiReply {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export interface AiService {
  complete(request: AiRequest): Promise<AiReply>;
}
