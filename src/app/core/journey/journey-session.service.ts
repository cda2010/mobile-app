import { Injectable, computed, signal } from '@angular/core';
import {
  JourneyStep,
  PaymentOrder,
  ProductJourney
} from '../../shared/models/payment.models';
import type { IntegrationScreen } from '../../shared/models/gateway.models';

@Injectable({ providedIn: 'root' })
export class JourneySessionService {
  readonly journey = signal<ProductJourney | null>(null);
  readonly stepIndex = signal(0);
  readonly answers = signal<Record<string, unknown>>({});
  readonly paymentOrder = signal<PaymentOrder | null>(null);
  readonly attemptId = signal<string | null>(null);
  /** Écran Product Gateway courant (FORM / message…). */
  readonly gatewayScreen = signal<IntegrationScreen | null>(null);

  readonly currentStep = computed<JourneyStep | null>(() => {
    const j = this.journey();
    if (!j) return null;
    return j.steps[this.stepIndex()] ?? null;
  });

  readonly progress = computed(() => {
    const j = this.journey();
    if (!j?.steps.length) return 0;
    return (this.stepIndex() + 1) / j.steps.length;
  });

  start(journey: ProductJourney, attemptId: string): void {
    this.journey.set(this.withGatewayFormStep(journey));
    this.stepIndex.set(0);
    this.answers.set({});
    this.paymentOrder.set(null);
    this.attemptId.set(attemptId);
    this.gatewayScreen.set(null);
  }

  patchAnswers(partial: Record<string, unknown>): void {
    this.answers.update((a) => ({ ...a, ...partial }));
  }

  next(): boolean {
    const j = this.journey();
    if (!j) return false;
    if (this.stepIndex() >= j.steps.length - 1) return false;
    this.stepIndex.update((i) => i + 1);
    return true;
  }

  back(): boolean {
    if (this.stepIndex() <= 0) return false;
    this.stepIndex.update((i) => i - 1);
    return true;
  }

  reset(): void {
    this.journey.set(null);
    this.stepIndex.set(0);
    this.answers.set({});
    this.paymentOrder.set(null);
    this.attemptId.set(null);
    this.gatewayScreen.set(null);
  }

  /** Saute à la première étape du type donné (PIN, RESULT, GATEWAY_FORM…). */
  goToType(type: string): boolean {
    const j = this.journey();
    if (!j) return false;
    const idx = j.steps.findIndex((s) => String(s.type).toUpperCase() === type.toUpperCase());
    if (idx < 0) return false;
    this.stepIndex.set(idx);
    return true;
  }

  setGatewayScreen(screen: IntegrationScreen | null): void {
    this.gatewayScreen.set(screen);
  }

  /** Garantit une étape GATEWAY_FORM après BILL_FORM pour le drive API. */
  private withGatewayFormStep(journey: ProductJourney): ProductJourney {
    if (journey.steps.some((s) => String(s.type).toUpperCase() === 'GATEWAY_FORM')) {
      return journey;
    }
    const steps = [...journey.steps];
    const billIdx = steps.findIndex((s) => String(s.type).toUpperCase() === 'BILL_FORM');
    const insertAt = billIdx >= 0 ? billIdx + 1 : Math.min(1, steps.length);
    steps.splice(insertAt, 0, {
      code: 'GATEWAY',
      type: 'GATEWAY_FORM',
      title: 'Saisie'
    });
    return { ...journey, steps };
  }
}
