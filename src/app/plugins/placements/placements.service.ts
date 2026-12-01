import { Injectable, computed, signal } from '@angular/core';
import {
  DEMO_FUNDS,
  type FundSubscription,
  type InvestmentFund
} from './data';

/** Catalogue OPCVM et souscriptions (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class PlacementsService {
  private readonly fundsSignal = signal<InvestmentFund[]>(
    DEMO_FUNDS.map((f) => ({ ...f }))
  );
  private readonly subscriptionsSignal = signal<FundSubscription[]>([]);
  private readonly selectedId = signal<string | null>(DEMO_FUNDS[0]?.id ?? null);

  readonly funds = this.fundsSignal.asReadonly();
  readonly subscriptions = this.subscriptionsSignal.asReadonly();

  readonly selected = computed(() => {
    const id = this.selectedId();
    return this.fundsSignal().find((f) => f.id === id) ?? this.fundsSignal()[0] ?? null;
  });

  readonly count = computed(() => this.fundsSignal().length);

  select(id: string): void {
    if (this.fundsSignal().some((f) => f.id === id)) {
      this.selectedId.set(id);
    }
  }

  fundById(id: string): InvestmentFund | undefined {
    return this.fundsSignal().find((f) => f.id === id);
  }

  subscribe(fundId: string, amount: number): FundSubscription | null {
    const fund = this.fundById(fundId);
    if (!fund) return null;
    const value = Math.max(fund.minAmount, Math.round(amount));
    const sub: FundSubscription = {
      id: 'sub-' + Date.now(),
      fundId: fund.id,
      fundName: fund.name,
      amount: value,
      subscribedAt: new Date().toISOString()
    };
    this.subscriptionsSignal.update((list) => [sub, ...list]);
    return sub;
  }
}
