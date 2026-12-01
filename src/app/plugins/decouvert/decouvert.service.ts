import { Injectable, computed, signal } from '@angular/core';
import { HIGH_USAGE_THRESHOLD, INITIAL_OVERDRAFT, type OverdraftState } from './data';

/** État du découvert autorisé (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class DecouvertService {
  private readonly stateSignal = signal<OverdraftState>({ ...INITIAL_OVERDRAFT });

  readonly state = this.stateSignal.asReadonly();

  readonly usagePct = computed(() => {
    const s = this.stateSignal();
    if (s.authorizedLimit <= 0) return 0;
    return Math.min(100, Math.round((s.used / s.authorizedLimit) * 100));
  });

  readonly isHighUsage = computed(() => this.usagePct() >= HIGH_USAGE_THRESHOLD);

  readonly availablePct = computed(() => {
    const s = this.stateSignal();
    if (s.authorizedLimit <= 0) return 0;
    return Math.min(100, Math.round((s.available / s.authorizedLimit) * 100));
  });
}
