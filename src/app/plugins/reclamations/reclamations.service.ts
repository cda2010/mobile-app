import { Injectable, computed, signal } from '@angular/core';
import { INITIAL_TICKETS, type Ticket, type TicketMessage } from './data';

/** Réclamations formelles (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class ReclamationsService {
  private readonly ticketsSignal = signal<Ticket[]>(
    INITIAL_TICKETS.map((t) => ({
      ...t,
      messages: t.messages.map((m) => ({ ...m }))
    }))
  );
  private readonly selectedId = signal<string | null>(INITIAL_TICKETS[0]?.id ?? null);

  readonly tickets = this.ticketsSignal.asReadonly();

  readonly selected = computed(() => {
    const id = this.selectedId();
    return this.ticketsSignal().find((t) => t.id === id) ?? null;
  });

  readonly openCount = computed(
    () =>
      this.ticketsSignal().filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS')
        .length
  );

  select(id: string): void {
    if (this.ticketsSignal().some((t) => t.id === id)) {
      this.selectedId.set(id);
    }
  }

  ticketById(id: string): Ticket | undefined {
    return this.ticketsSignal().find((t) => t.id === id);
  }

  create(subject: string, body: string): Ticket {
    const ticket: Ticket = {
      id: 'rec-' + Date.now(),
      subject: subject.trim() || 'Réclamation',
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: 'msg-' + Date.now(),
          author: 'client',
          body: body.trim() || subject.trim(),
          at: new Date().toISOString()
        }
      ]
    };
    this.ticketsSignal.update((list) => [ticket, ...list]);
    this.selectedId.set(ticket.id);
    return ticket;
  }

  addMessage(ticketId: string, body: string): TicketMessage | null {
    const text = body.trim();
    if (!text) return null;

    const message: TicketMessage = {
      id: 'msg-' + Date.now(),
      author: 'client',
      body: text,
      at: new Date().toISOString()
    };

    let updated: Ticket | null = null;
    this.ticketsSignal.update((list) =>
      list.map((t) => {
        if (t.id !== ticketId) return t;
        updated = {
          ...t,
          status: t.status === 'CLOSED' ? 'IN_PROGRESS' : t.status,
          messages: [...t.messages, message]
        };
        return updated;
      })
    );
    return updated ? message : null;
  }
}
