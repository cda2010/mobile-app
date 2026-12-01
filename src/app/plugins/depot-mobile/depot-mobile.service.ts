import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_DEPOSITS,
  STATUS_LABELS,
  TYPE_LABELS,
  type DepositStatus,
  type DepositType,
  type MobileDeposit
} from './data';

/** État runtime dépôt mobile (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class DepotMobileService {
  private readonly depositsSignal = signal<MobileDeposit[]>(
    INITIAL_DEPOSITS.map((d) => ({ ...d }))
  );

  readonly deposits = this.depositsSignal.asReadonly();
  readonly count = computed(() => this.depositsSignal().length);

  typeLabel(type: DepositType): string {
    return TYPE_LABELS[type];
  }

  statusLabel(status: DepositStatus): string {
    return STATUS_LABELS[status];
  }

  submitCash(amount: number): MobileDeposit {
    const deposit: MobileDeposit = {
      id: 'dep-' + Date.now(),
      type: 'CASH',
      amount: Math.max(5_000, Math.round(amount)),
      status: 'CONFIRMED',
      at: new Date().toISOString(),
      pickupCode: this.generatePickupCode()
    };
    this.depositsSignal.update((list) => [deposit, ...list]);
    return deposit;
  }

  submitCheque(amount: number): MobileDeposit {
    const deposit: MobileDeposit = {
      id: 'dep-' + Date.now(),
      type: 'CHEQUE',
      amount: Math.max(5_000, Math.round(amount)),
      status: 'PENDING',
      at: new Date().toISOString()
    };
    this.depositsSignal.update((list) => [deposit, ...list]);
    return deposit;
  }

  private generatePickupCode(): string {
    const n = Math.floor(10000 + Math.random() * 90000);
    return `AG-${n}`;
  }
}
