import { Injectable, computed, signal } from '@angular/core';
import { INITIAL_CHEQUES, type DigitalCheque, type DigitalChequeStatus } from './data';

/** Chéquier numérique — gestion des chèques (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class ChequierNumService {
  private readonly chequesSignal = signal<DigitalCheque[]>(
    INITIAL_CHEQUES.map((c) => ({ ...c }))
  );

  readonly cheques = this.chequesSignal.asReadonly();

  readonly availableCount = computed(
    () => this.chequesSignal().filter((c) => c.status === 'AVAILABLE').length
  );

  readonly opposedCount = computed(
    () => this.chequesSignal().filter((c) => c.status === 'OPPOSED').length
  );

  availableForOpposition(): DigitalCheque[] {
    return this.chequesSignal().filter((c) => c.status === 'AVAILABLE');
  }

  requestNewBook(): DigitalCheque[] {
    const base = this.chequesSignal().length;
    const next: DigitalCheque[] = Array.from({ length: 5 }, (_, i) => ({
      id: 'chq-' + Date.now() + '-' + i,
      number: String(1_000_000 + base + i + 1).padStart(7, '0'),
      status: 'PENDING' as DigitalChequeStatus
    }));
    this.chequesSignal.update((list) => [...next, ...list]);
    return next;
  }

  oppose(id: string): DigitalCheque | null {
    let updated: DigitalCheque | null = null;
    this.chequesSignal.update((list) =>
      list.map((c) => {
        if (c.id !== id || c.status !== 'AVAILABLE') return c;
        updated = { ...c, status: 'OPPOSED' };
        return updated;
      })
    );
    return updated;
  }
}
