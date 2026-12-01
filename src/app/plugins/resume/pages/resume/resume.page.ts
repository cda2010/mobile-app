import { Component, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { AuthService } from '../../../../core/auth/auth.service';
import { ErrorNormalizerService } from '../../../../core/error/error-normalizer.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { IdempotencyService } from '../../../../core/idempotency/idempotency.service';
import {
  GatewayScreenDriverService,
  type GatewayDriveOptions
} from '../../../../core/journey/gateway-screen-driver.service';
import { JourneySessionService } from '../../../../core/journey/journey-session.service';
import { ProductCatalogService } from '../../../../core/catalog/product-catalog.service';
import { CapabilityRegistryService } from '../../../../core/plugin/capability-registry.service';
import { CmJourneyBackButtonComponent } from '../../../../shell/presentation/cm-journey-back-button.component';
import { P2JourneyRendererComponent } from '../../../../shared/components/p2-journey-renderer.component';
import { P2LoaderComponent } from '../../../../shared/components/p2-loader.component';
import type { ProductJourney } from '../../../../shared/models/payment.models';

/**
 * Étapes minimales d'une reprise : le gateway décide laquelle afficher.
 * `GATEWAY_FORM` pour un formulaire restant, `PIN` pour un code, `RESULT` à la fin.
 */
const RESUME_JOURNEY: ProductJourney = {
  productCode: 'RESUME',
  name: 'Poursuivre l’opération',
  journeyCode: 'RESUME',
  version: 1,
  steps: [
    { code: 'GATEWAY', type: 'GATEWAY_FORM', title: 'Saisie' },
    { code: 'PIN', type: 'PIN', title: 'Confirmation' },
    { code: 'RESULT', type: 'RESULT', title: 'Résultat' }
  ]
};

/**
 * Reprise d'une opération en attente — `/resume/:paymentId`.
 *
 * Le paiement garde son état côté payment-2 : on recharge son écran courant
 * (`GET /gateway/payments/{id}`) et on rejoue le parcours là où il s'est arrêté.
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
  templateUrl: './resume.page.html',
  styleUrls: ['./resume.page.scss']
})
export class ResumePage implements OnInit, OnDestroy {
  @ViewChild('renderer') renderer?: P2JourneyRendererComponent;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly driver = inject(GatewayScreenDriverService);
  private readonly catalog = inject(ProductCatalogService);
  private readonly capabilities = inject(CapabilityRegistryService);
  private readonly idempotency = inject(IdempotencyService);
  private readonly errors = inject(ErrorNormalizerService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly session = inject(JourneySessionService);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly productLabel = signal('Opération');

  private paymentId = '';

  private get stepType(): string {
    return String(this.session.currentStep()?.type || '').toUpperCase();
  }

  get hideHeader(): boolean {
    return this.stepType === 'RESULT' && !this.loading() && !this.error();
  }

  get immersive(): boolean {
    return this.stepType === 'GATEWAY_FORM' || this.stepType === 'PIN' || this.stepType === 'RESULT';
  }

  get inGatewayJourney(): boolean {
    return (
      !this.loading() &&
      !this.error() &&
      (this.stepType === 'GATEWAY_FORM' || this.stepType === 'PIN')
    );
  }

  async ngOnInit(): Promise<void> {
    this.paymentId = this.route.snapshot.paramMap.get('paymentId') || '';
    if (!this.paymentId) {
      await this.router.navigateByUrl('/tabs/history');
      return;
    }
    await this.auth.ensurePayment2Session();
    const { attemptId } = this.idempotency.newAttempt();
    this.session.start(RESUME_JOURNEY, attemptId);
    await this.load();
  }

  ngOnDestroy(): void {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.reset();
  }

  /** Premier écran de reprise : retour à l'historique. */
  async abandonJourney(): Promise<void> {
    this.driver.stopPolling();
    this.driver.clearHistory();
    await this.router.navigateByUrl('/tabs/history');
  }

  onJourneyRestored(step: 'GATEWAY_FORM' | 'PIN'): void {
    if (step === 'PIN') {
      this.renderer?.clearPin();
    }
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      await this.driver.resume(this.paymentId, this.driveOptions);
      await this.labelProduct();
    } catch (e) {
      const n = this.errors.normalize(e);
      this.error.set(n.message || 'Impossible de reprendre cette opération');
    } finally {
      this.loading.set(false);
    }
  }

  /** Soumission d'un formulaire restant (ex. choix du moyen de paiement). */
  async onGatewayFormSubmit(values: Record<string, unknown>): Promise<void> {
    const merged = { ...this.session.answers(), ...values };
    this.session.patchAnswers(merged);
    await this.send('SUBMIT_FORM', merged, 'Validation échouée');
  }

  async onConfirmOtp(otp: string): Promise<void> {
    await this.send('SUBMIT_OTP', { otp }, 'Code refusé');
  }

  async onDone(): Promise<void> {
    this.driver.stopPolling();
    await this.router.navigateByUrl('/tabs/history');
  }

  async back(): Promise<void> {
    await this.router.navigateByUrl('/tabs/history');
  }

  private async send(
    action: string,
    data: Record<string, unknown>,
    fallbackMessage: string
  ): Promise<void> {
    this.busy.set(true);
    try {
      await this.driver.submit(this.paymentId, action, data, this.driveOptions);
    } catch (e) {
      const n = this.errors.normalize(e);
      await this.showToast(n.message || fallbackMessage);
      this.renderer?.clearPin();
    } finally {
      this.busy.set(false);
    }
  }

  private get driveOptions(): GatewayDriveOptions {
    return {
      onOtpPrompt: () => this.renderer?.clearPin(),
      onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
    };
  }

  /**
   * Le parcours rendu attend un nom de produit dans les réponses de session ;
   * à la reprise il vient du paiement, pas d'un choix utilisateur.
   *
   * Le nom vient du catalogue payment-2 — la reprise marche pour n'importe quel
   * produit, y compris un produit publié après la livraison de l'app. Le libellé
   * déclaré par le plugin qui le sert ne prend le relais que hors ligne.
   */
  private async labelProduct(): Promise<void> {
    const code = String(this.session.paymentOrder()?.productCode || '').toUpperCase();
    const capability = this.capabilities.resolve(code);
    const product = code ? await this.catalog.resolve(code) : null;
    const label = product?.name || capability?.label || 'Opération';
    this.productLabel.set(label);
    this.session.patchAnswers({
      productName: label,
      // Le récapitulatif facture attend un nom de facturier ; à la reprise on
      // n'a que le produit, son libellé fait l'affaire.
      ...(capability?.pluginId === 'bill-payment' ? { billerName: label } : {})
    });
  }

  private async showToast(message: string): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t(message),
      duration: 3200,
      color: 'danger'
    });
    await t.present();
  }
}
