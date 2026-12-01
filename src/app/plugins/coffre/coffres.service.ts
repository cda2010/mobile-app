import { Injectable, computed, signal } from '@angular/core';
import {
  DEPOSIT_AMOUNTS,
  INITIAL_COFFRES,
  type Coffre,
  type CoffreGoal
} from './data';

/** État runtime des coffres (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class CoffresService {
  private readonly listSignal = signal<Coffre[]>(
    INITIAL_COFFRES.map((c) => ({ ...c }))
  );
  private readonly selectedId = signal<string | null>(INITIAL_COFFRES[0]?.id ?? null);

  readonly list = this.listSignal.asReadonly();
  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((c) => c.id === id) ?? list[0] ?? null;
  });
  readonly count = computed(() => this.listSignal().length);
  readonly totalBalance = computed(() =>
    this.listSignal().reduce((sum, c) => sum + c.balance, 0)
  );

  progress(c: Coffre): number {
    if (c.target <= 0) return 0;
    return Math.min(100, Math.round((c.balance / c.target) * 100));
  }

  select(id: string): void {
    if (this.listSignal().some((c) => c.id === id)) {
      this.selectedId.set(id);
    }
  }

  create(input: { name: string; target: number; goal: CoffreGoal }): Coffre {
    const coffre: Coffre = {
      id: 'cf-' + Date.now(),
      name: input.name.trim() || 'Mon coffre',
      balance: 0,
      target: Math.max(10_000, input.target || 100_000),
      goal: input.goal || 'autre',
      locked: false,
      createdAt: new Date().toISOString().slice(0, 10)
    };
    this.listSignal.update((list) => [...list, coffre]);
    this.selectedId.set(coffre.id);
    return coffre;
  }

  deposit(id: string, amount: number): Coffre | null {
    const value =
      DEPOSIT_AMOUNTS.find((a) => a === amount) ??
      (amount > 0 ? Math.round(amount) : 0);
    if (value <= 0) return null;

    let updated: Coffre | null = null;
    this.listSignal.update((list) =>
      list.map((c) => {
        if (c.id !== id || c.locked) return c;
        updated = { ...c, balance: c.balance + value };
        return updated;
      })
    );
    return updated;
  }

  /**
   * Crédit après succès gateway — ignore le verrou local (le paiement est déjà
   * débité côté payment-2).
   */
  creditFromPayment(id: string, amount: number): Coffre | null {
    const value = amount > 0 ? Math.round(amount) : 0;
    if (value <= 0) return null;
    let updated: Coffre | null = null;
    this.listSignal.update((list) =>
      list.map((c) => {
        if (c.id !== id) return c;
        updated = { ...c, balance: c.balance + value };
        return updated;
      })
    );
    return updated;
  }

  withdraw(id: string, amount: number): Coffre | null {
    const value = amount > 0 ? Math.round(amount) : 0;
    if (value <= 0) return null;

    let updated: Coffre | null = null;
    this.listSignal.update((list) =>
      list.map((c) => {
        if (c.id !== id || c.locked) return c;
        if (c.balance < value) return c;
        updated = { ...c, balance: c.balance - value };
        return updated;
      })
    );
    return updated;
  }

  toggleLock(id: string): Coffre | null {
    let updated: Coffre | null = null;
    this.listSignal.update((list) =>
      list.map((c) => {
        if (c.id !== id) return c;
        updated = { ...c, locked: !c.locked };
        return updated;
      })
    );
    return updated;
  }
}
