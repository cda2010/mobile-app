import { Injectable, computed, signal } from '@angular/core';
import { INITIAL_PROFILE, type MicroCreditProfile } from './data';

/** Score et offre micro-crédit (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class MicroCreditService {
  private readonly profileSignal = signal<MicroCreditProfile>({ ...INITIAL_PROFILE });

  readonly profile = this.profileSignal.asReadonly();
  readonly score = computed(() => this.profileSignal().score);
  readonly eligibleAmount = computed(() => this.profileSignal().eligibleAmount);
  readonly offerRate = computed(() => this.profileSignal().offerRate);
  readonly status = computed(() => this.profileSignal().status);

  readonly scoreLabel = computed(() => {
    const s = this.score();
    if (s >= 80) return 'Excellent';
    if (s >= 60) return 'Bon';
    if (s >= 40) return 'Moyen';
    return 'Faible';
  });

  readonly isEligible = computed(() => this.status() === 'eligible' || this.status() === 'granted');

  requestOffer(): MicroCreditProfile {
    const current = this.profileSignal();
    const updated: MicroCreditProfile = {
      ...current,
      status: 'pending'
    };
    this.profileSignal.set(updated);

    setTimeout(() => {
      this.profileSignal.set({
        ...updated,
        status: 'granted',
        eligibleAmount: Math.round(updated.eligibleAmount * 1.05)
      });
    }, 1200);

    return updated;
  }
}
