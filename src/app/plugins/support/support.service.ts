import { Injectable, computed, signal } from '@angular/core';
import {
  AGENT_REPLIES,
  FAQ_ITEMS,
  INITIAL_MESSAGES,
  type FaqItem,
  type SupportMessage
} from './data';

/** État runtime du chat support (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class SupportService {
  private readonly messagesSignal = signal<SupportMessage[]>(
    INITIAL_MESSAGES.map((m) => ({ ...m }))
  );

  readonly messages = this.messagesSignal.asReadonly();
  readonly faq = FAQ_ITEMS;

  readonly lastMessage = computed(() => {
    const list = this.messagesSignal();
    return list.length ? list[list.length - 1] : null;
  });

  sendMessage(text: string): SupportMessage {
    const trimmed = text.trim();
    const userMsg: SupportMessage = {
      id: 'msg-' + Date.now(),
      from: 'user',
      text: trimmed,
      at: new Date().toISOString()
    };
    this.messagesSignal.update((list) => [...list, userMsg]);

    const faqMatch = FAQ_ITEMS.find(
      (f) => f.question.toLowerCase() === trimmed.toLowerCase()
    );
    const replyText = faqMatch
      ? faqMatch.answer
      : AGENT_REPLIES[Math.floor(Math.random() * AGENT_REPLIES.length)];

    const agentMsg: SupportMessage = {
      id: 'msg-' + (Date.now() + 1),
      from: 'agent',
      text: replyText,
      at: new Date(Date.now() + 800).toISOString()
    };
    this.messagesSignal.update((list) => [...list, agentMsg]);
    return userMsg;
  }

  sendFaq(item: FaqItem): SupportMessage {
    return this.sendMessage(item.question);
  }
}
