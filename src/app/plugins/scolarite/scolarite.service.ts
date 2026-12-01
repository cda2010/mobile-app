import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_PAYMENTS,
  SCHOOLS,
  type School,
  type SchoolPayment
} from './data';

/** État runtime frais scolaires (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class ScolariteService {
  private readonly schoolsSignal = signal<School[]>(SCHOOLS.map((s) => ({ ...s })));
  private readonly paymentsSignal = signal<SchoolPayment[]>(
    INITIAL_PAYMENTS.map((p) => ({ ...p }))
  );

  readonly schools = this.schoolsSignal.asReadonly();
  readonly payments = this.paymentsSignal.asReadonly();

  readonly recent = computed(() => this.paymentsSignal().slice(0, 5));

  schoolById(id: string): School | undefined {
    return this.schoolsSignal().find((s) => s.id === id);
  }

  pay(input: {
    schoolId: string;
    studentName: string;
    amount: number;
    term: string;
  }): SchoolPayment | null {
    const school = this.schoolById(input.schoolId);
    const name = input.studentName.trim();
    const amount = Math.max(1_000, Math.round(input.amount));
    const term = input.term.trim();
    if (!school || !name || !term || amount <= 0) return null;

    const payment: SchoolPayment = {
      id: 'sp-' + Date.now(),
      schoolId: school.id,
      schoolName: school.name,
      studentName: name,
      amount,
      term,
      at: new Date().toISOString()
    };
    this.paymentsSignal.update((list) => [payment, ...list]);
    return payment;
  }
}
