import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../api/payment2-api.client';
import { EventBusService } from '../event-bus/event-bus.service';
import { APP_EVENTS } from '../plugin/plugin.types';
import {
  cloneScreen,
  hiddenDefaultsFromIntegrationScreen,
  isPassThroughForm,
  screenPaymentId,
  withoutPendingAmount,
  type IntegrationScreen
} from '@payment2/gateway-core';
import {
  isAmbiguousStatus,
  type PaymentOrder,
  type PaymentOrderStatus
} from '../../shared/models/payment.models';
import { JourneySessionService } from './journey-session.service';

/** Garde-fou : un parcours qui reboucle (WAIT → poll → WAIT…) finit par s'arrêter. */
const MAX_DEPTH = 12;
const POLL_RETRY_MS = 3000;

export interface GatewayDriveOptions {
  /**
   * Publie `PAYMENT_CREATED` sur le premier écran.
   * Vrai à la création d'un paiement, faux lors d'une reprise.
   */
  announceCreation?: boolean;
  /** Complète un FORM avec des champs produit que le gateway n'expose pas. */
  enrich?: (screen: IntegrationScreen) => IntegrationScreen;
  /**
   * Valeurs déjà connues pour ce FORM. Si non vide, le formulaire n'est pas
   * affiché : ces valeurs sont soumises et l'écran suivant est joué.
   */
  prefillSubmit?: (screen: IntegrationScreen) => Record<string, unknown> | null;
  /** Un code est (re)demandé — l'appelant vide son pavé. */
  onOtpPrompt?: () => void;
  /** Le parcours dépasse `MAX_DEPTH`. */
  onTooDeep?: () => void;
}

/** Frame restaurable au retour arrière (FORM / OTP uniquement). */
interface GatewayHistoryFrame {
  screen: IntegrationScreen;
  answers: Record<string, unknown>;
  stepType: 'GATEWAY_FORM' | 'PIN';
}

/**
 * Pilote les `IntegrationScreen` de `/api/v1/gateway` sur la session parcours.
 *
 * Le gateway décrit lui-même l'écran suivant (FORM, ENTER_OTP, WAIT, SUCCESS…) :
 * ce service traduit ce contrat en étapes `JourneySessionService`, que
 * `p2-journey-renderer` affiche. Il est donc indépendant du produit, ce qui
 * permet de reprendre une opération à partir de son seul `paymentId`.
 */
@Injectable({ providedIn: 'root' })
export class GatewayScreenDriverService {
  private readonly api = inject(Payment2ApiClient);
  private readonly events = inject(EventBusService);
  private readonly session = inject(JourneySessionService);

  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  /** Écrans précédents (local) — le backend ne propose pas de GO_BACK. */
  private history: GatewayHistoryFrame[] = [];

  /** Charge l'écran courant d'un paiement et le joue — reprise d'une opération. */
  async resume(paymentId: string, opts: GatewayDriveOptions = {}): Promise<void> {
    this.clearHistory();
    const screen = await firstValueFrom(this.api.getGatewayPayment(paymentId));
    await this.drive(screen, opts);
  }

  /** Soumet une action (`SUBMIT_FORM`, `SUBMIT_OTP`…) puis joue l'écran renvoyé. */
  async submit(
    paymentId: string,
    action: string,
    data: Record<string, unknown> = {},
    opts: GatewayDriveOptions = {}
  ): Promise<void> {
    const frame = this.captureCurrent();
    const screen = await firstValueFrom(
      this.api.submitGatewayAction(paymentId, action, data)
    );
    if (frame) {
      this.history.push(frame);
    }
    await this.drive(screen, opts, 0);
  }

  /** True s'il existe un écran gateway précédent à restaurer. */
  canGoBack(): boolean {
    return this.history.length > 0;
  }

  /**
   * Restaure l'écran précédent sans appeler payment-2.
   * @returns le type d'étape restauré, ou `null` si pile vide.
   */
  goBack(): 'GATEWAY_FORM' | 'PIN' | null {
    const prev = this.history.pop();
    if (!prev) return null;
    this.stopPolling();
    this.session.answers.set({ ...prev.answers });
    this.session.setGatewayScreen(cloneScreen(prev.screen));
    this.session.goToType(prev.stepType);
    return prev.stepType;
  }

  clearHistory(): void {
    this.history = [];
  }

  /** Route un écran vers l'étape de parcours qui sait l'afficher. */
  async drive(screen: IntegrationScreen, opts: GatewayDriveOptions = {}, depth = 0): Promise<void> {
    if (depth > MAX_DEPTH) {
      opts.onTooDeep?.();
      return;
    }

    const paymentId = screenPaymentId(screen) || this.session.paymentOrder()?.paymentOrderId;
    if (paymentId) {
      this.session.paymentOrder.set(this.toOrder(screen, paymentId));
      if (depth === 0 && opts.announceCreation) {
        this.events.publish({
          type: APP_EVENTS.PAYMENT_CREATED,
          payload: { paymentOrderId: paymentId }
        });
      }
    }

    // `data` décrit le paiement (montant, devise, référence) quel que soit le type
    // d'écran : sans lui, une reprise arrivant droit sur la saisie du code
    // afficherait un récapitulatif à 0.
    if (screen.data && typeof screen.data === 'object') {
      this.session.patchAnswers(withoutPendingAmount(screen.data as Record<string, unknown>));
    }

    const type = String(screen.type || '').toUpperCase();

    if (type === 'ENTER_OTP') {
      this.session.setGatewayScreen(screen);
      this.session.goToType('PIN');
      opts.onOtpPrompt?.();
      return;
    }

    if (type === 'SUCCESS' || type === 'FAILURE') {
      this.stopPolling();
      this.clearHistory();
      const order = this.toOrder(screen, paymentId || 'UNKNOWN');
      this.session.paymentOrder.set(order);
      this.session.setGatewayScreen(null);
      this.events.publish({
        type: outcomeEvent(order.status),
        payload: { paymentOrderId: order.paymentOrderId }
      });
      this.session.goToType('RESULT');
      return;
    }

    if (type === 'FORM' || type === 'DISPLAY_MESSAGE') {
      // Valeurs masquées du schéma : non saisissables, mais exigées au submit.
      const hidden = hiddenDefaultsFromIntegrationScreen(screen);
      if (Object.keys(hidden).length) {
        this.session.patchAnswers(hidden);
      }
      const enriched = opts.enrich ? opts.enrich(screen) : screen;

      // Étape de passage : le backend n'attend plus rien (montant déjà fourni à
      // la création, par exemple). L'afficher n'offrirait qu'un bouton à pousser.
      if (paymentId && isPassThroughForm(enriched)) {
        await this.advance(paymentId, 'SUBMIT_FORM', {}, opts, depth + 1);
        return;
      }

      const known = paymentId ? opts.prefillSubmit?.(enriched) : null;
      if (paymentId && known && Object.keys(known).length) {
        await this.advance(paymentId, 'SUBMIT_FORM', known, opts, depth + 1);
        return;
      }

      this.session.setGatewayScreen(enriched);
      this.session.goToType('GATEWAY_FORM');
      return;
    }

    if (type === 'WAIT' || type === 'REDIRECT') {
      this.stopPolling();
      this.session.setGatewayScreen(screen);
      if (type === 'REDIRECT' && screen.url) {
        try {
          window.open(screen.url, '_blank', 'noopener,noreferrer');
        } catch {
          /* popup bloquée — le polling prend le relais */
        }
      }
      this.session.goToType('RESULT');
      if (paymentId) {
        const delaySec = Math.max(1, Number(screen.pollAfterSeconds ?? 2));
        this.pollTimer = setTimeout(() => {
          void this.poll(paymentId, depth, opts);
        }, delaySec * 1000);
      }
      return;
    }

    // Écran inconnu mais paiement identifié → demander le code.
    if (paymentId) {
      this.session.setGatewayScreen(screen);
      this.session.goToType('PIN');
      opts.onOtpPrompt?.();
    }
  }

  stopPolling(): void {
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
  }

  /** Snapshot de l'écran affiché — pour pousser l'historique au submit. */
  private captureCurrent(): GatewayHistoryFrame | null {
    const screen = this.session.gatewayScreen();
    if (!screen) return null;
    const type = String(screen.type || '').toUpperCase();
    if (type !== 'FORM' && type !== 'DISPLAY_MESSAGE' && type !== 'ENTER_OTP') {
      return null;
    }
    return {
      screen: cloneScreen(screen),
      answers: { ...this.session.answers() },
      stepType: type === 'ENTER_OTP' ? 'PIN' : 'GATEWAY_FORM'
    };
  }

  /** Avance interne (pass-through, poll) — n'empile pas l'historique. */
  private async advance(
    paymentId: string,
    action: string,
    data: Record<string, unknown>,
    opts: GatewayDriveOptions,
    depth: number
  ): Promise<void> {
    const screen = await firstValueFrom(this.api.submitGatewayAction(paymentId, action, data));
    await this.drive(screen, opts, depth);
  }

  private async poll(paymentId: string, depth: number, opts: GatewayDriveOptions): Promise<void> {
    try {
      const screen = await firstValueFrom(this.api.getGatewayPayment(paymentId));
      await this.drive(screen, opts, depth + 1);
    } catch {
      this.pollTimer = setTimeout(() => {
        void this.poll(paymentId, depth + 1, opts);
      }, POLL_RETRY_MS);
    }
  }

  private toOrder(screen: IntegrationScreen, paymentId: string): PaymentOrder {
    const type = String(screen.type || '').toUpperCase();
    let status: PaymentOrderStatus = 'VALIDATING';
    if (type === 'SUCCESS') status = 'SUCCESS';
    else if (type === 'FAILURE') status = 'FAILED';
    else if (type === 'ENTER_OTP') status = 'PENDING_AUTHENTICATION';
    else if (type === 'WAIT' || type === 'REDIRECT') status = 'PROCESSING';

    const answers = this.session.answers();
    const amountNum = Number(screen.data?.['amount'] ?? answers['amount']);
    return {
      paymentOrderId: paymentId,
      productCode: text(screen.meta?.['catalogServiceCode']) || text(answers['productCode']),
      journeyCode: text(screen.meta?.['journeyCode']) || text(answers['productJourneyCode']),
      status,
      amount: Number.isFinite(amountNum)
        ? { value: amountNum, currency: text(screen.data?.['currency']) || 'XOF' }
        : undefined,
      createdAt: new Date().toISOString(),
      message: screen.message || undefined
    };
  }
}

function outcomeEvent(status: PaymentOrderStatus): string {
  if (status === 'SUCCESS') return APP_EVENTS.PAYMENT_COMPLETED;
  if (isAmbiguousStatus(status)) return APP_EVENTS.PAYMENT_PENDING;
  return APP_EVENTS.PAYMENT_FAILED;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}
