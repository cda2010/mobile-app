import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { APP_EVENTS } from '@coris/plugin-sdk';
import { EventBusService } from '../../core/event-bus/event-bus.service';
import type { ConfirmState } from '../../shell/confirm/confirm.page';
import type { CheckoutRequest, CheckoutSession } from './checkout.types';

/**
 * API du tool checkout — appelée par les features.
 * Ne connaît pas le métier (fuel, meal…) : uniquement request + commit.
 */
@Injectable({ providedIn: 'root' })
export class CheckoutService {
  private readonly router = inject(Router);
  private readonly events = inject(EventBusService);

  private readonly sessionSignal = signal<CheckoutSession | null>(null);
  readonly session = this.sessionSignal.asReadonly();

  /** Démarre un checkout et navigue vers `/checkout`. */
  start(request: CheckoutRequest): void {
    const session: CheckoutSession = {
      ...request,
      id: 'ck-' + Date.now(),
      createdAt: Date.now(),
      fee: request.fee ?? 0,
      accountLabel: request.accountLabel ?? 'Wallet Coris Money',
      partyLabel: request.partyLabel ?? 'Bénéficiaire',
      partyName: request.partyName ?? request.title,
      partySub: request.partySub ?? request.subtitle ?? '',
      partyIcon: request.partyIcon ?? 'card-outline',
      successTitle: request.successTitle ?? 'Paiement validé'
    };
    this.sessionSignal.set(session);
    void this.router.navigateByUrl('/checkout');
  }

  clear(): void {
    this.sessionSignal.set(null);
  }

  cancel(): void {
    const s = this.sessionSignal();
    if (s) {
      this.events.publish({
        type: APP_EVENTS.CHECKOUT_CANCELLED,
        payload: {
          id: s.id,
          pluginId: s.pluginId,
          intent: s.intent
        }
      });
    }
    const returnTo = s?.returnTo ?? '/tabs/home';
    this.clear();
    void this.router.navigateByUrl(returnTo);
  }

  /** PIN OK → commit feature → événement → écran succès. */
  async complete(): Promise<void> {
    const s = this.sessionSignal();
    if (!s) {
      void this.router.navigateByUrl('/tabs/home');
      return;
    }

    try {
      await s.commit?.();
    } catch {
      // Le commit a échoué : rester sur checkout (la feature peut toast).
      return;
    }

    this.events.publish({
      type: APP_EVENTS.CHECKOUT_SUCCEEDED,
      payload: {
        id: s.id,
        pluginId: s.pluginId,
        intent: s.intent,
        amount: s.amount,
        payload: s.payload
      }
    });

    const state: ConfirmState = {
      title: s.successTitle ?? 'Paiement validé',
      amount: s.amount,
      body: s.successBody,
      ref: 'CK' + Math.floor(100000 + Math.random() * 899999),
      fee: s.fee ?? 0,
      account: s.accountLabel,
      rows: s.rows ?? [],
      returnTo: s.returnTo
    };

    this.clear();
    void this.router.navigate(['/confirm'], { state });
  }
}
