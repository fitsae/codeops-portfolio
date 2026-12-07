import { Injectable, Logger } from '@nestjs/common';
import { TriageService } from '../triage/triage.service';
import type { CreateSupportMessageDto } from './dto/create-support-message.dto';

export interface SupportMessage {
  id: number;
  name: string;
  phone: string;
  message: string;
  status: 'PENDING_TRIAGE' | 'CLASSIFIED' | 'FALLBACK';
  category?: string;
  confidence?: number;
  reason?: string;
  createdAt: string;
}

@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);
  private readonly messages = new Map<number, SupportMessage>();
  private nextId = 1;

  constructor(private readonly triage: TriageService) {}

  // Returns before classification starts. The caller never waits for the model.
  create(dto: CreateSupportMessageDto): {
    id: number;
    status: 'PENDING_TRIAGE';
  } {
    const message: SupportMessage = {
      id: this.nextId++,
      name: dto.name,
      phone: dto.phone,
      message: dto.message,
      status: 'PENDING_TRIAGE',
      createdAt: new Date().toISOString(),
    };
    this.messages.set(message.id, message);

    this.classifyInBackground(message.id, message.message).catch((err) =>
      this.logger.error(
        `triage crashed for message=${message.id}: ${String(err)}`,
      ),
    );
    return { id: message.id, status: 'PENDING_TRIAGE' };
  }

  find(id: number): SupportMessage | undefined {
    return this.messages.get(id);
  }

  private async classifyInBackground(id: number, text: string): Promise<void> {
    const verdict = await this.triage.classify(text);
    const message = this.messages.get(id);
    if (!message) {
      return;
    }
    message.status =
      verdict.status === 'classified' ? 'CLASSIFIED' : 'FALLBACK';
    message.category = verdict.category;
    message.confidence = verdict.confidence;
    message.reason = verdict.reason;
  }
}
