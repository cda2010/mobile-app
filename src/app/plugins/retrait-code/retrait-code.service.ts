import { Injectable, computed, signal } from '@angular/core';
import {
  CODE_TTL_MINUTES,
  INITIAL_CODES,
  STATUS_LABELS,
  type WithdrawalCode,
  type WithdrawalCodeStatus
} from './data';

/** État runtime retrait sans carte (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class RetraitCodeService {
  private readonly codesSignal = signal<WithdrawalCode[]>(
    INITIAL_CODES.map((c) => ({ ...c }))
  );

  readonly codes = this.codesSignal.asReadonly();

  readonly activeCodes = computed(() =>
    this.refreshExpired(this.codesSignal()).filter((c) => c.status === 'ACTIVE')
  );

  readonly count = computed(() => this.activeCodes().length);

  statusLabel(status: WithdrawalCodeStatus): string {
    return STATUS_LABELS[status];
  }

  generate(amount: number): WithdrawalCode {
    const code: WithdrawalCode = {
      id: 'wc-' + Date.now(),
      amount: Math.max(5_000, Math.round(amount)),
      code: this.randomCode(),
      expiresAt: new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString(),
      status: 'ACTIVE'
    };
    this.codesSignal.update((list) => [code, ...list]);
    return code;
  }

  remainingMs(code: WithdrawalCode, now = Date.now()): number {
    if (code.status !== 'ACTIVE') return 0;
    return Math.max(0, new Date(code.expiresAt).getTime() - now);
  }

  refreshExpired(list: WithdrawalCode[]): WithdrawalCode[] {
    const now = Date.now();
    let changed = false;
    const next = list.map((c) => {
      if (c.status === 'ACTIVE' && new Date(c.expiresAt).getTime() <= now) {
        changed = true;
        return { ...c, status: 'EXPIRED' as const };
      }
      return c;
    });
    if (changed) this.codesSignal.set(next);
    return next;
  }

  private randomCode(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
  }
}
