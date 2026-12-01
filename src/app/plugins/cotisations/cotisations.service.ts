import { Injectable, computed, signal } from '@angular/core';
import {
  DUE_AMOUNTS,
  INITIAL_ASSOCIATIONS,
  type Association,
  type AssociationPeriod
} from './data';

/** État runtime des associations (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class CotisationsService {
  private readonly listSignal = signal<Association[]>(
    INITIAL_ASSOCIATIONS.map((a) => ({ ...a }))
  );
  private readonly selectedId = signal<string | null>(
    INITIAL_ASSOCIATIONS[0]?.id ?? null
  );

  readonly list = this.listSignal.asReadonly();

  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((a) => a.id === id) ?? list[0] ?? null;
  });

  readonly count = computed(() => this.listSignal().length);

  readonly dueCount = computed(
    () => this.listSignal().filter((a) => a.myStatus === 'DUE').length
  );

  readonly totalDue = computed(() =>
    this.listSignal()
      .filter((a) => a.myStatus === 'DUE')
      .reduce((sum, a) => sum + a.dueAmount, 0)
  );

  select(id: string): void {
    if (this.listSignal().some((a) => a.id === id)) {
      this.selectedId.set(id);
    }
  }

  getById(id: string): Association | null {
    return this.listSignal().find((a) => a.id === id) ?? null;
  }

  create(input: { name: string; dueAmount: number; period?: AssociationPeriod }): Association {
    const dueAmount =
      DUE_AMOUNTS.find((a) => a === input.dueAmount) ??
      Math.max(1_000, input.dueAmount || 5_000);
    const association: Association = {
      id: 'as-' + Date.now(),
      name: input.name.trim() || 'Mon association',
      dueAmount,
      period: input.period ?? 'mensuelle',
      membersCount: 1,
      myStatus: 'DUE'
    };
    this.listSignal.update((list) => [...list, association]);
    this.selectedId.set(association.id);
    return association;
  }

  payDues(id: string): Association | null {
    let updated: Association | null = null;
    this.listSignal.update((list) =>
      list.map((a) => {
        if (a.id !== id || a.myStatus === 'PAID') return a;
        updated = { ...a, myStatus: 'PAID' as const };
        return updated;
      })
    );
    return updated;
  }
}
