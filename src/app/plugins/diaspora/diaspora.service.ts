import { Injectable, computed, signal } from '@angular/core';
import { INITIAL_INBOUND, type InboundTransfer } from './data';

/** État runtime des envois entrants (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class DiasporaService {
  private readonly listSignal = signal<InboundTransfer[]>(
    INITIAL_INBOUND.map((t) => ({ ...t }))
  );

  readonly list = this.listSignal.asReadonly();

  readonly pending = computed(() =>
    this.listSignal().filter((t) => t.status === 'PENDING' || t.status === 'READY')
  );

  readonly pendingCount = computed(() => this.pending().length);

  readonly readyCount = computed(
    () => this.listSignal().filter((t) => t.status === 'READY').length
  );

  findByReference(ref: string): InboundTransfer | null {
    const normalized = ref.trim().toUpperCase();
    if (!normalized) return null;
    return (
      this.listSignal().find((t) => t.reference.toUpperCase() === normalized) ?? null
    );
  }

  getById(id: string): InboundTransfer | null {
    return this.listSignal().find((t) => t.id === id) ?? null;
  }

  collect(id: string): InboundTransfer | null {
    let updated: InboundTransfer | null = null;
    this.listSignal.update((list) =>
      list.map((t) => {
        if (t.id !== id || t.status === 'COLLECTED') return t;
        if (t.status !== 'READY') return t;
        updated = { ...t, status: 'COLLECTED' as const };
        return updated;
      })
    );
    return updated;
  }
}
