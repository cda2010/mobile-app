import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_PAYMENTS,
  INITIAL_PROFILE,
  type MerchantPayment,
  type MerchantProfile
} from './data';

/** État runtime espace marchand (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class MarchandService {
  private readonly profileSignal = signal<MerchantProfile>({ ...INITIAL_PROFILE });
  private readonly paymentsSignal = signal<MerchantPayment[]>(
    INITIAL_PAYMENTS.map((p) => ({ ...p }))
  );

  readonly profile = this.profileSignal.asReadonly();
  readonly payments = this.paymentsSignal.asReadonly();

  readonly paymentCount = computed(() => this.paymentsSignal().length);

  readonly todayPayments = computed(() =>
    this.paymentsSignal().filter((p) => this.isToday(p.at))
  );

  shareText(): string {
    const p = this.profileSignal();
    return `${p.name} — Code caisse : ${p.tillCode}`;
  }

  private isToday(iso: string): boolean {
    try {
      const d = new Date(iso);
      const now = new Date();
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    } catch {
      return false;
    }
  }
}
