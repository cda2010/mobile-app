import { Component, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
import { CoffresService } from '../../coffres.service';
import { COFFRE_FALLBACK_NAME, COFFRE_PRODUCT_CODE } from '../../product';

const DISPLAY_STEPS: JourneyStep[] = [
  { code: 'GATEWAY', type: 'GATEWAY_FORM', title: 'Saisie' },
  { code: 'PIN', type: 'PIN', title: 'Confirmation' },
  { code: 'RESULT', type: 'RESULT', title: 'Résultat' }
];

/**
 * Dépôt coffre — produit `COFFRE` payment-2 (même schéma que facture / checkout) :
 * montant + moyen de paiement (PAYER) + OTP via `p2-journey-renderer`.
 */
@Component({
  standalone: true,
  imports: [
    IonicModule,
    P2JourneyRendererComponent,
    P2LoaderComponent,
    CmJourneyBackButtonComponent,
    TranslatePipe
  ],
  template: `
    @if (!hideHeader) {
      <ion-header class="ion-no-border" [class.chrome-minimal]="minimalChrome">
        <ion-toolbar>
          <ion-buttons slot="start">
            <cm-journey-back-button
              defaultHref="/coffre"
              [inJourney]="started()"
              (abandon)="abandonJourney()"
              (restored)="onJourneyRestored($event)"
            />
          </ion-buttons>
          @if (!minimalChrome) {
            <ion-title>{{ title | t }}</ion-title>
          }
        </ion-toolbar>
      </ion-header>
    }

    <ion-content [fullscreen]="immersive">
      <div class="cm-page" [class.cm-page-flush]="immersive">
        @if (loading()) {
          <p2-loader [label]="'Ouverture du dépôt…' | t" />
        } @else if (!started()) {
          <p class="pay-error">{{ 'Dépôt impossible à démarrer' | t }}</p>
          <button type="button" class="cta on" (click)="start()">
            {{ 'Réessayer' | t }}
          </button>
        } @else {
          <p2-journey-renderer
            #renderer
            [busy]="busy()"
            [gatewayScreen]="session.gatewayScreen()"
            (gatewayFormSubmit)="onGatewayFormSubmit($event)"
            (confirmOtp)="onConfirmOtp($event)"
            (done)="onDone()"
          />
        }
      </div>
    </ion-content>
  `,
  styles: `
    .pay-error {
      margin: 1.5rem 0 1rem;
      text-align: center;
      font-size: 0.9rem;
      color: var(--cm-label);
    }
    .cta {
      display: block;
      width: calc(100% - 2.5rem);
      margin: 0 auto;
      height: 52px;
      border: 0;
      border-radius: 14px;
      background: var(--cm-line);
      color: var(--cm-faint);
      font-size: 0.95rem;
      font-weight: 800;
    }
    .cta.on {
      background: var(--cm-blue);
      color: var(--cm-on-blue);
    }
  `
})
export class CoffrePayPage implements OnInit, OnDestroy {
  @ViewChild('renderer') renderer?: P2JourneyRendererComponent;

  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly driver = inject(GatewayScreenDriverService);
  private readonly catalog = inject(ProductCatalogService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private readonly coffres = inject(CoffresService);
  private readonly idempotency = inject(IdempotencyService);
  private readonly errors = inject(ErrorNormalizerService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly router = inject(Router);
  readonly session = inject(JourneySessionService);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly started = signal(false);
  readonly productName = signal(COFFRE_FALLBACK_NAME);

  private coffreId = '';
  private coffreName = '';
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
    if (!this.started()) return this.productName();
    if (this.stepType === 'GATEWAY_FORM') {
      return this.session.gatewayScreen()?.title || 'Dépôt coffre';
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

  async ngOnInit(): Promise<void> {
    const q = this.route.snapshot.queryParamMap;
    const nav = (history.state || {}) as Record<string, unknown>;
    this.coffreId = String(q.get('coffreId') || nav['coffreId'] || '').trim();
    this.coffreName = String(q.get('coffreName') || nav['coffreName'] || '').trim();
    this.amount = Number(q.get('amount') || nav['amount'] || 0);

    if (this.coffreId) {
      this.coffres.select(this.coffreId);
      const c = this.coffres.selected();
      if (c && !this.coffreName) this.coffreName = c.name;
    }

    try {
      await this.auth.ensurePayment2Session();
      await this.clientAccounts.load();
      if (!this.coffreId || !(this.amount > 0)) {
        await this.showToast('Choisissez un montant à déposer');
        await this.router.navigateByUrl('/coffre');
        return;
      }
      await this.start();
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message);
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy(): void {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.reset();
  }

  async abandonJourney(): Promise<void> {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.setGatewayScreen(null);
    this.started.set(false);
    await this.router.navigate(['/coffre-detail'], {
      queryParams: { id: this.coffreId }
    });
  }

  onJourneyRestored(step: 'GATEWAY_FORM' | 'PIN'): void {
    if (step === 'PIN') {
      this.renderer?.clearPin();
    }
  }

  async start(): Promise<void> {
    this.busy.set(true);
    try {
      const { attemptId } = this.idempotency.newAttempt();
      const journey = await this.catalog.journey(
        COFFRE_PRODUCT_CODE,
        DISPLAY_STEPS,
        COFFRE_FALLBACK_NAME
      );
      this.productName.set(journey.name);
      this.session.start(journey, attemptId);

      const active = this.clientAccounts.active();
      // Pas de `provider` rail : le hostFlow catalogue (COFFRE) orchestre ;
      // le moyen de paiement est choisi via payMethods → payProvider.
      const body: StartProductRequest = {
        amount: this.amount,
        currency: 'XOF',
        customerReference: `MOB-COFFRE-${this.coffreId}-${Date.now()}`,
        phoneNumber: active?.msisdn,
        idempotencyKey: this.idempotency.keyFor(attemptId),
        coffreId: this.coffreId,
        coffreName: this.coffreName
      };
      const screen = await firstValueFrom(this.api.startProduct(COFFRE_PRODUCT_CODE, body));

      this.session.patchAnswers({
        productName: this.productName(),
        amount: this.amount,
        coffreId: this.coffreId,
        coffreName: this.coffreName,
        ...this.clientAccounts.gatewaySourceDefaults(active?.rail)
      });
      this.started.set(true);
      this.driver.clearHistory();
      await this.driver.drive(screen, this.driveOptions);
    } catch (e) {
      await this.showToast(
        this.errors.normalize(e).message || 'Dépôt impossible à démarrer'
      );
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
      coffreId: this.coffreId,
      coffreName: this.coffreName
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
      const credited = this.coffres.creditFromPayment(this.coffreId, this.amount);
      if (credited) {
        await this.showToast(
          this.i18n.t('coffre.depositBody', {
            amount: formatFcfa(this.amount),
            name: credited.name,
            balance: formatFcfa(credited.balance)
          }),
          'success'
        );
      }
    }
    await this.router.navigate(['/coffre-detail'], {
      queryParams: { id: this.coffreId }
    });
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
      color
    });
    await t.present();
  }
}
