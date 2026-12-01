import { Injectable, computed, signal } from '@angular/core';
import { DAILY_LIMIT_AMOUNTS, INITIAL_CARD_STATE, type CardState } from './data';

/** État runtime des contrôles carte (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class CarteControlesService {
  private readonly stateSignal = signal<CardState>({ ...INITIAL_CARD_STATE });

  readonly state = this.stateSignal.asReadonly();
  readonly dailyLimits = DAILY_LIMIT_AMOUNTS;

  readonly maskedPan = computed(() => {
    const raw = this.stateSignal().virtualNumber.replace(/\s/g, '');
    const last4 = raw.slice(-4);
    return `•••• •••• •••• ${last4}`;
  });

  readonly isActive = computed(() => !this.stateSignal().frozen);

  setFrozen(frozen: boolean): void {
    this.stateSignal.update((s) => ({ ...s, frozen }));
  }

  toggleFrozen(): void {
    this.stateSignal.update((s) => ({ ...s, frozen: !s.frozen }));
  }

  setEcommerce(enabled: boolean): void {
    this.stateSignal.update((s) => ({ ...s, ecommerceEnabled: enabled }));
  }

  setAbroad(enabled: boolean): void {
    this.stateSignal.update((s) => ({ ...s, abroadEnabled: enabled }));
  }

  setContactless(enabled: boolean): void {
    this.stateSignal.update((s) => ({ ...s, contactlessEnabled: enabled }));
  }

  setDailyLimit(limit: number): void {
    const value = Math.max(5_000, Math.round(limit));
    this.stateSignal.update((s) => ({ ...s, dailyLimit: value }));
  }
}
