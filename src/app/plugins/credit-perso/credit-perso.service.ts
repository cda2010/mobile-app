import { Injectable, computed, signal } from '@angular/core';
import {
  DEMO_OFFERS,
  type CreditPersoOffer,
  type CreditPersoRequest
} from './data';

/** Simulateur et demandes de crédit personnel (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class CreditPersoService {
  private readonly offersSignal = signal<CreditPersoOffer[]>(
    DEMO_OFFERS.map((o) => ({ ...o }))
  );
  private readonly requestsSignal = signal<CreditPersoRequest[]>([]);

  readonly offers = this.offersSignal.asReadonly();
  readonly requests = this.requestsSignal.asReadonly();
  readonly pendingCount = computed(
    () => this.requestsSignal().filter((r) => r.status === 'pending').length
  );

  /** Mensualité amortissable (taux annuel en %). */
  simulate(amount: number, months: number, rate: number): number {
    const principal = Math.max(0, Math.round(amount));
    const n = Math.max(1, Math.round(months));
    const annual = Math.max(0, rate) / 100;
    if (annual === 0) return Math.round(principal / n);
    const r = annual / 12;
    const factor = Math.pow(1 + r, n);
    const payment = (principal * r * factor) / (factor - 1);
    return Math.round(payment);
  }

  totalCost(amount: number, months: number, rate: number): number {
    return this.simulate(amount, months, rate) * months;
  }

  interestTotal(amount: number, months: number, rate: number): number {
    return Math.max(0, this.totalCost(amount, months, rate) - amount);
  }

  submitRequest(input: {
    amount: number;
    months: number;
    rate: number;
    purpose: string;
  }): CreditPersoRequest {
    const monthlyPayment = this.simulate(input.amount, input.months, input.rate);
    const req: CreditPersoRequest = {
      id: 'cp-' + Date.now(),
      amount: Math.round(input.amount),
      months: Math.round(input.months),
      rate: input.rate,
      monthlyPayment,
      purpose: input.purpose.trim() || 'Projet personnel',
      status: 'pending',
      submittedAt: new Date().toISOString()
    };
    this.requestsSignal.update((list) => [req, ...list]);
    return req;
  }
}
