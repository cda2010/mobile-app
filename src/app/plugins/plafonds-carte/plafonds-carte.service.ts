import { Injectable, signal } from '@angular/core';
import {
  INITIAL_LIMITS,
  LIMIT_AMOUNTS,
  type ChannelLimits,
  type LimitChannel
} from './data';

/** Plafonds carte par canal (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class PlafondsCarteService {
  private readonly limitsSignal = signal<ChannelLimits>({ ...INITIAL_LIMITS });

  readonly limits = this.limitsSignal.asReadonly();
  readonly amountOptions = LIMIT_AMOUNTS;

  get(channel: LimitChannel): number {
    return this.limitsSignal()[channel];
  }

  set(channel: LimitChannel, value: number): void {
    const amount = Math.max(5_000, Math.round(value));
    this.limitsSignal.update((l) => ({ ...l, [channel]: amount }));
  }

  saveAll(next: ChannelLimits): void {
    this.limitsSignal.set({
      atm: Math.max(5_000, Math.round(next.atm)),
      pos: Math.max(5_000, Math.round(next.pos)),
      ecommerce: Math.max(5_000, Math.round(next.ecommerce)),
      dailyTotal: Math.max(5_000, Math.round(next.dailyTotal))
    });
  }
}
