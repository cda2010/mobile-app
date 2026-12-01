import { Injectable, signal } from '@angular/core';
import { INITIAL_WALLET_STATE, type WalletPayState } from './data';

/** État Apple Pay / Google Pay (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class WalletPayService {
  private readonly stateSignal = signal<WalletPayState>({ ...INITIAL_WALLET_STATE });

  readonly state = this.stateSignal.asReadonly();

  setApplePayLinked(linked: boolean): void {
    this.stateSignal.update((s) => ({ ...s, applePayLinked: linked }));
  }

  setGooglePayLinked(linked: boolean): void {
    this.stateSignal.update((s) => ({ ...s, googlePayLinked: linked }));
  }

  toggleApplePay(): void {
    this.stateSignal.update((s) => ({ ...s, applePayLinked: !s.applePayLinked }));
  }

  toggleGooglePay(): void {
    this.stateSignal.update((s) => ({ ...s, googlePayLinked: !s.googlePayLinked }));
  }
}
