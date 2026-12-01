import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_SUBSCRIPTIONS,
  type Subscription,
  type SubscriptionFilter,
  type SubscriptionStatus
} from './data';

/** État runtime des abonnements (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class AbonnementsService {
  private readonly listSignal = signal<Subscription[]>(
    INITIAL_SUBSCRIPTIONS.map((s) => ({ ...s }))
  );
  private readonly selectedId = signal<string | null>(
    INITIAL_SUBSCRIPTIONS[0]?.id ?? null
  );
  private readonly filterSignal = signal<SubscriptionFilter>('ALL');

  readonly list = this.listSignal.asReadonly();
  readonly filter = this.filterSignal.asReadonly();

  readonly filtered = computed(() => {
    const f = this.filterSignal();
    const list = this.listSignal();
    if (f === 'ALL') return list;
    return list.filter((s) => s.status === f);
  });

  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((s) => s.id === id) ?? list[0] ?? null;
  });

  readonly count = computed(() => this.listSignal().length);

  readonly activeCount = computed(
    () => this.listSignal().filter((s) => s.status === 'ACTIVE').length
  );

  setFilter(filter: SubscriptionFilter): void {
    this.filterSignal.set(filter);
  }

  select(id: string): void {
    if (this.listSignal().some((s) => s.id === id)) {
      this.selectedId.set(id);
    }
  }

  getById(id: string): Subscription | null {
    return this.listSignal().find((s) => s.id === id) ?? null;
  }

  private updateStatus(id: string, status: SubscriptionStatus): Subscription | null {
    let updated: Subscription | null = null;
    this.listSignal.update((list) =>
      list.map((s) => {
        if (s.id !== id) return s;
        updated = { ...s, status };
        return updated;
      })
    );
    return updated;
  }

  pause(id: string): Subscription | null {
    const sub = this.getById(id);
    if (!sub || sub.status !== 'ACTIVE') return null;
    return this.updateStatus(id, 'PAUSED');
  }

  resume(id: string): Subscription | null {
    const sub = this.getById(id);
    if (!sub || sub.status !== 'PAUSED') return null;
    return this.updateStatus(id, 'ACTIVE');
  }

  cancel(id: string): Subscription | null {
    const sub = this.getById(id);
    if (!sub || sub.status === 'CANCELLED') return null;
    return this.updateStatus(id, 'CANCELLED');
  }
}
