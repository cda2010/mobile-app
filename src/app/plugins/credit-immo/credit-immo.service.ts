import { Injectable, computed, signal } from '@angular/core';
import { DEMO_LOANS, type MortgageLoan } from './data';

/** Suivi des crédits immobiliers (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class CreditImmoService {
  private readonly loansSignal = signal<MortgageLoan[]>(
    DEMO_LOANS.map((l) => ({
      ...l,
      schedule: l.schedule.map((s) => ({ ...s }))
    }))
  );
  private readonly selectedId = signal<string | null>(DEMO_LOANS[0]?.id ?? null);

  readonly loans = this.loansSignal.asReadonly();

  readonly selected = computed(() => {
    const id = this.selectedId();
    return this.loansSignal().find((l) => l.id === id) ?? this.loansSignal()[0] ?? null;
  });

  readonly totalRemaining = computed(() =>
    this.loansSignal().reduce((sum, l) => sum + l.remainingCapital, 0)
  );

  readonly count = computed(() => this.loansSignal().length);

  select(id: string): void {
    if (this.loansSignal().some((l) => l.id === id)) {
      this.selectedId.set(id);
    }
  }

  loanById(id: string): MortgageLoan | undefined {
    return this.loansSignal().find((l) => l.id === id);
  }

  progressPaid(loan: MortgageLoan): number {
    const firstCapital = loan.schedule[0]?.capital ?? 0;
    const initial = loan.remainingCapital + firstCapital;
    if (initial <= 0) return 0;
    const repaid = initial - loan.remainingCapital;
    return Math.min(100, Math.round((repaid / initial) * 100));
  }
}
