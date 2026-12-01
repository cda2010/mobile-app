import { Injectable, signal } from '@angular/core';
import { INITIAL_SAVINGS, type SavingsBookState } from './data';

/** Livret d’épargne et intérêts (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class LivretService {
  private readonly stateSignal = signal<SavingsBookState>({ ...INITIAL_SAVINGS });

  readonly state = this.stateSignal.asReadonly();

  /** Intérêts simples sur la durée (démo). */
  simulate(amount: number, months: number): number {
    const principal = Math.max(0, Math.round(amount));
    const duration = Math.max(1, Math.round(months));
    const rate = this.stateSignal().rateApr / 100;
    return Math.round(principal * rate * (duration / 12));
  }
}
