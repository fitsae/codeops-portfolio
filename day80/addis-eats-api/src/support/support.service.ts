import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { TriageService } from '../triage/triage.service';
import { JOB_CLASSIFY, TRIAGE_QUEUE } from '../queue/queue.names';
import type { CreateSupportMessageDto } from './dto/create-support-message.dto';
import { currentReqId } from '../common/request-context';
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

  constructor(
    private readonly triage: TriageService,
    @InjectQueue(TRIAGE_QUEUE) private readonly queue: Queue,
  ) {}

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

    // If the enqueue fails, the message stays PENDING_TRIAGE, and the weekly sweep picks it up.
    // If the enqueue fails, the message stays PENDING_TRIAGE, and the weekly sweep picks it up.
    this.queue
      .add(
        JOB_CLASSIFY,
        { id: message.id, message: message.message, reqId: currentReqId() },
        {
          jobId: `triage-${message.id}`,
          removeOnComplete: true,
          removeOnFail: true,
        },
      )
      .catch((err) =>
        this.logger.error(
          `could not enqueue triage id=${message.id}: ${String(err)}`,
        ),
      );

    return { id: message.id, status: 'PENDING_TRIAGE' };
  }

  find(id: number): SupportMessage | undefined {
    return this.messages.get(id);
  }

  // Called by the triage worker. Never throws, because TriageService never throws.
  async classifyNow(id: number, text: string): Promise<void> {
    const verdict = await this.triage.classify(text);
    const message = this.messages.get(id);
    if (!message) {
      this.logger.warn(`triage result dropped, message ${id} no longer exists`);
      return;
    }
    message.status =
      verdict.status === 'classified' ? 'CLASSIFIED' : 'FALLBACK';
    message.category = verdict.category;
    message.confidence = verdict.confidence;
    message.reason = verdict.reason;
  }

  // Called by the maintenance worker. Re-enqueues messages that are still unclassified.
  async requeueOrphans(olderThanMs: number): Promise<number> {
    const cutoff = Date.now() - olderThanMs;
    let requeued = 0;
    for (const m of this.messages.values()) {
      if (m.status === 'PENDING_TRIAGE' && Date.parse(m.createdAt) <= cutoff) {
        await this.queue.add(
          JOB_CLASSIFY,
          { id: m.id, message: m.message },
          { jobId: `triage-${m.id}` },
        );
        requeued++;
      }
    }
    return requeued;
  }
}
