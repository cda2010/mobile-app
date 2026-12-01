import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_REQUESTS,
  type MoneyRequest,
  type MoneyRequestStatus
} from './data';

/** État runtime des demandes d’argent (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class DemandeArgentService {
  private readonly listSignal = signal<MoneyRequest[]>(
    INITIAL_REQUESTS.map((r) => ({ ...r }))
  );
  private readonly selectedId = signal<string | null>(INITIAL_REQUESTS[0]?.id ?? null);

  readonly list = this.listSignal.asReadonly();

  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((r) => r.id === id) ?? list[0] ?? null;
  });

  readonly count = computed(() => this.listSignal().length);

  readonly pendingCount = computed(
    () => this.listSignal().filter((r) => r.status === 'PENDING').length
  );

  readonly totalPending = computed(() =>
    this.listSignal()
      .filter((r) => r.status === 'PENDING')
      .reduce((sum, r) => sum + r.amount, 0)
  );

  select(id: string): void {
    if (this.listSignal().some((r) => r.id === id)) {
      this.selectedId.set(id);
    }
  }

  create(input: { label: string; amount: number; note?: string }): MoneyRequest {
    const request: MoneyRequest = {
      id: 'req-' + Date.now(),
      label: input.label.trim() || 'Demande',
      amount: Math.max(500, Math.round(input.amount)),
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      note: input.note?.trim() || undefined
    };
    this.listSignal.update((list) => [request, ...list]);
    this.selectedId.set(request.id);
    return request;
  }

  cancel(id: string): MoneyRequest | null {
    return this.updateStatus(id, 'CANCELLED');
  }

  markPaid(id: string): MoneyRequest | null {
    return this.updateStatus(id, 'PAID');
  }

  private updateStatus(id: string, status: MoneyRequestStatus): MoneyRequest | null {
    let updated: MoneyRequest | null = null;
    this.listSignal.update((list) =>
      list.map((r) => {
        if (r.id !== id || r.status !== 'PENDING') return r;
        updated = { ...r, status };
        return updated;
      })
    );
    return updated;
  }

  statusLabel(status: MoneyRequestStatus): string {
    switch (status) {
      case 'PENDING':
        return 'En attente';
      case 'PAID':
        return 'Payée';
      case 'CANCELLED':
        return 'Annulée';
    }
  }
}
