import { Component, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
import { ClientAccountsService } from '../../../../core/accounts/client-accounts.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { ProductCatalogService } from '../../../../core/catalog/product-catalog.service';
import { ErrorNormalizerService } from '../../../../core/error/error-normalizer.service';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { IdempotencyService } from '../../../../core/idempotency/idempotency.service';
import {
  GatewayScreenDriverService,
  type GatewayDriveOptions
} from '../../../../core/journey/gateway-screen-driver.service';
import { JourneySessionService } from '../../../../core/journey/journey-session.service';
import { CmJourneyBackButtonComponent } from '../../../../shell/presentation/cm-journey-back-button.component';
import { P2JourneyRendererComponent } from '../../../../shared/components/p2-journey-renderer.component';
import { P2LoaderComponent } from '../../../../shared/components/p2-loader.component';
import type { StartProductRequest } from '../../../../shared/models/gateway.models';
import type { JourneyStep } from '../../../../shared/models/payment.models';
import { TontinesService } from '../../tontines.service';
import { TONTINE_FALLBACK_NAME, TONTINE_PAYMENT_PRODUCT_CODE } from '../../product';

const DISPLAY_STEPS: JourneyStep[] = [
  { code: 'GATEWAY', type: 'GATEWAY_FORM', title: 'Saisie' },
  { code: 'PIN', type: 'PIN', title: 'Confirmation' },
  { code: 'RESULT', type: 'RESULT', title: 'Résultat' }
];

/**
 * Cotisation — parcours du produit CHECKOUT (compte à débiter + OTP).
 * Le compte crédité n'est pas une étape de CHECKOUT : l'identifiant de la
 * tontine voyage dans le contexte du paiement.
 */
@Component({
  standalone: true,
  imports: [
    IonicModule,
    RouterLink,
    P2JourneyRendererComponent,
    P2LoaderComponent,
    CmJourneyBackButtonComponent,
    TranslatePipe
  ],
  templateUrl: './tontine-pay.page.html',
  styleUrls: ['./tontine-pay.page.scss']
})
export class TontinePayPage implements OnDestroy {
  @ViewChild('renderer') renderer?: P2JourneyRendererComponent;

  private readonly router = inject(Router);
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly driver = inject(GatewayScreenDriverService);
  private readonly catalog = inject(ProductCatalogService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private readonly idempotency = inject(IdempotencyService);
  private readonly errors = inject(ErrorNormalizerService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly session = inject(JourneySessionService);
  readonly store = inject(TontinesService);

  readonly busy = signal(false);
  readonly started = signal(false);
  readonly productName = signal(TONTINE_FALLBACK_NAME);

  private tontineId = '';
  private tontineName = '';
  private inviteCode = '';
  private round = 1;
  private amount = 0;

  private get stepType(): string {
    return String(this.session.currentStep()?.type || '').toUpperCase();
  }

  get hideHeader(): boolean {
    return this.started() && this.stepType === 'RESULT';
  }

  get minimalChrome(): boolean {
    return this.started() && this.stepType === 'GATEWAY_FORM';
  }

  get immersive(): boolean {
    if (!this.started()) return false;
    return this.stepType === 'GATEWAY_FORM' || this.stepType === 'PIN' || this.stepType === 'RESULT';
  }

  get title(): string {
    if (this.stepType === 'GATEWAY_FORM') {
      return this.session.gatewayScreen()?.title || 'Cotisation';
    }
    return this.session.currentStep()?.title || this.productName();
  }

  private get driveOptions(): GatewayDriveOptions {
    return {
      announceCreation: true,
      onOtpPrompt: () => this.renderer?.clearPin(),
      onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
    };
  }

  ngOnDestroy(): void {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.reset();
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async submit(): Promise<void> {
    const t = this.store.selected();
    if (!t || t.myPaid) return;
    this.tontineId = t.id;
    this.tontineName = t.name;
    this.inviteCode = t.inviteCode;
    this.round = t.round;
    this.amount = t.contribution;
    await this.start();
  }

  async abandonJourney(): Promise<void> {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.setGatewayScreen(null);
    this.started.set(false);
  }

  onJourneyRestored(step: 'GATEWAY_FORM' | 'PIN'): void {
    if (step === 'PIN') {
      this.renderer?.clearPin();
    }
  }

  async start(): Promise<void> {
    this.busy.set(true);
    try {
      await this.auth.ensurePayment2Session();
      await this.clientAccounts.load();
      const { attemptId } = this.idempotency.newAttempt();
      const journey = await this.catalog.journey(
        TONTINE_PAYMENT_PRODUCT_CODE,
        DISPLAY_STEPS,
        TONTINE_FALLBACK_NAME
      );
      this.productName.set(journey.name);
      this.session.start(journey, attemptId);

      const active = this.clientAccounts.active();
      const context = {
        tontineId: this.tontineId,
        tontineName: this.tontineName,
        inviteCode: this.inviteCode,
        round: this.round,
        beneficiaryName: this.store.selected()
          ? this.store.nextBeneficiary(this.store.selected()!)
          : ''
      };
      const body: StartProductRequest = {
        amount: this.amount,
        currency: 'XOF',
        customerReference: `MOB-TONTINE-${this.tontineId}-${Date.now()}`,
        phoneNumber: active?.msisdn,
        idempotencyKey: this.idempotency.keyFor(attemptId),
        data: context,
        ...context
      };
      const screen = await firstValueFrom(
        this.api.startProduct(TONTINE_PAYMENT_PRODUCT_CODE, body)
      );

      this.session.patchAnswers({
        productName: this.productName(),
        amount: this.amount,
        ...context,
        ...this.clientAccounts.gatewaySourceDefaults(active?.rail)
      });
      this.started.set(true);
      this.driver.clearHistory();
      await this.driver.drive(screen, this.driveOptions);
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message || 'Cotisation impossible à démarrer');
      this.started.set(false);
    } finally {
      this.busy.set(false);
    }
  }

  async onGatewayFormSubmit(values: Record<string, unknown>): Promise<void> {
    const merged = {
      ...this.session.answers(),
      ...values,
      amount: this.amount,
      tontineId: this.tontineId,
      tontineName: this.tontineName
    };
    this.session.patchAnswers(merged);
    await this.send('SUBMIT_FORM', merged, 'Validation échouée');
  }

  async onConfirmOtp(otp: string): Promise<void> {
    await this.send('SUBMIT_OTP', { otp }, 'Code refusé');
  }

  async onDone(): Promise<void> {
    this.driver.stopPolling();
    if (this.session.paymentOrder()?.status === 'SUCCESS') {
      const updated = this.store.payContribution(this.tontineId);
      if (updated) {
        await this.showToast(
          this.i18n.t('tontine.payBody', {
            amount: formatFcfa(updated.contribution),
            round: updated.round,
            name: updated.name,
            pot: formatFcfa(this.store.pot(updated))
          }),
          'success'
        );
      }
    }
    this.session.reset();
    this.started.set(false);
    await this.router.navigateByUrl('/tontine-detail');
  }

  private async send(
    action: string,
    data: Record<string, unknown>,
    fallbackMessage: string
  ): Promise<void> {
    const paymentId = this.session.paymentOrder()?.paymentOrderId;
    if (!paymentId) return;

    this.busy.set(true);
    try {
      await this.driver.submit(paymentId, action, data, this.driveOptions);
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message || fallbackMessage);
      this.renderer?.clearPin();
    } finally {
      this.busy.set(false);
    }
  }

  private async showToast(message: string, color: 'danger' | 'success' | 'dark' = 'danger'): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t(message),
      duration: 3200,
      color,
      position: 'bottom'
    });
    await t.present();
  }
}
