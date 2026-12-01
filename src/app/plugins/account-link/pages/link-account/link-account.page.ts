import { Component, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
import { ClientAccountsService } from '../../../../core/accounts/client-accounts.service';
import type { ClientAccount } from '../../../../core/accounts/client-account.model';
import { AuthService } from '../../../../core/auth/auth.service';
import { ProductCatalogService } from '../../../../core/catalog/product-catalog.service';
import { ErrorNormalizerService } from '../../../../core/error/error-normalizer.service';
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
import type { JourneyStep } from '../../../../shared/models/payment.models';
import { LINK_FALLBACK_NAME, LINK_PRODUCT_CODE } from '../../product';

/**
 * Emplacements d'affichage, pas des étapes métier : le produit en compte sept
 * côté payment-2, toutes servies en `IntegrationScreen` que le renderer place
 * dans l'une de ces trois surfaces.
 */
const DISPLAY_STEPS: JourneyStep[] = [
  { code: 'GATEWAY', type: 'GATEWAY_FORM', title: 'Saisie' },
  { code: 'PIN', type: 'PIN', title: 'Confirmation' },
  { code: 'RESULT', type: 'RESULT', title: 'Résultat' }
];

/**
 * Rattachement d'un compte — produit `LINK` de payment-2.
 *
 * Aucun choix n'est fait ici avant de démarrer : le produit déclare
 * `optionalProviderAtStart` et son premier pas est l'écran de sélection du
 * wallet. La page crée donc le parcours à l'ouverture et se contente de relayer
 * les écrans, ce qui laisse au catalogue la main sur les réseaux proposés.
 */
@Component({
  standalone: true,
  imports: [IonicModule, P2JourneyRendererComponent, P2LoaderComponent, CmJourneyBackButtonComponent, TranslatePipe],
  template: `
    @if (!hideHeader) {
      <ion-header class="ion-no-border" [class.chrome-minimal]="minimalChrome">
        <ion-toolbar>
          <ion-buttons slot="start">
            <cm-journey-back-button
              defaultHref="/tabs/home"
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
          <p2-loader [label]="'Ouverture du rattachement…' | t" />
        } @else if (!started()) {
          <p class="lnk-error">{{ 'Rattachement impossible à démarrer' | t }}</p>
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
    .lnk-error {
      margin: 1.5rem 0 1rem;
      text-align: center;
      font-size: 0.9rem;
      color: var(--cm-label);
    }
  `
})
export class LinkAccountPage implements OnInit, OnDestroy {
  @ViewChild('renderer') renderer?: P2JourneyRendererComponent;

  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly driver = inject(GatewayScreenDriverService);
  private readonly catalog = inject(ProductCatalogService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private readonly idempotency = inject(IdempotencyService);
  private readonly errors = inject(ErrorNormalizerService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly router = inject(Router);
  readonly session = inject(JourneySessionService);

  readonly loading = signal(true);
  readonly busy = signal(false);
  /** Vrai dès que le parcours existe côté payment-2. */
  readonly started = signal(false);
  /** Nom publié par le catalogue — repli plugin hors ligne. */
  readonly productName = signal(LINK_FALLBACK_NAME);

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
      return this.session.gatewayScreen()?.title || 'Saisie';
    }
    return this.session.currentStep()?.title || this.productName();
  }

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensurePayment2Session();
      await this.clientAccounts.load();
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

  /** Premier écran : quitter le rattachement (pas d'intro produit). */
  async abandonJourney(): Promise<void> {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.setGatewayScreen(null);
    this.started.set(false);
    await this.router.navigateByUrl('/tabs/home');
  }

  onJourneyRestored(step: 'GATEWAY_FORM' | 'PIN'): void {
    if (step === 'PIN') {
      this.renderer?.clearPin();
    }
  }

  /** Crée le parcours puis laisse la passerelle dérouler ses écrans. */
  async start(): Promise<void> {
    this.busy.set(true);
    try {
      const { attemptId } = this.idempotency.newAttempt();
      const journey = await this.catalog.journey(
        LINK_PRODUCT_CODE,
        DISPLAY_STEPS,
        LINK_FALLBACK_NAME
      );
      this.productName.set(journey.name);
      this.session.start(journey, attemptId);

      const screen = await firstValueFrom(
        this.api.startProduct(LINK_PRODUCT_CODE, {
          customerReference: `MOB-LINK-${Date.now()}`,
          idempotencyKey: this.idempotency.keyFor(attemptId)
        })
      );
      this.session.patchAnswers({ productName: this.productName() });
      this.started.set(true);
      this.driver.clearHistory();
      await this.driver.drive(screen, this.driveOptions);
    } catch (e) {
      await this.showToast(
        this.errors.normalize(e).message || 'Rattachement impossible à démarrer'
      );
      this.started.set(false);
    } finally {
      this.busy.set(false);
    }
  }

  async onGatewayFormSubmit(values: Record<string, unknown>): Promise<void> {
    this.session.patchAnswers(values);
    await this.send('SUBMIT_FORM', values, 'Validation échouée');
  }

  async onConfirmOtp(otp: string): Promise<void> {
    await this.send('SUBMIT_OTP', { otp }, 'Code refusé');
  }

  /**
   * Le compte n'est ajouté que si la passerelle a confirmé la liaison : un
   * parcours abandonné ou refusé ne doit rien laisser dans la liste.
   */
  async onDone(): Promise<void> {
    this.driver.stopPolling();
    if (this.session.paymentOrder()?.status === 'SUCCESS') {
      const account = this.linkedAccount();
      if (account) {
        this.clientAccounts.append(account);
        await this.showToast(`${this.i18n.t('Compte rattaché')} · ${account.name}`, 'success');
      }
    }
    await this.router.navigateByUrl('/tabs/home');
  }

  /**
   * Compte issu des réponses du parcours. Les clés sont celles que le produit
   * déclare dans ses `copyRequestFields` et son récapitulatif : le rail choisi,
   * le numéro validé et l'alias éventuel.
   */
  private linkedAccount(): ClientAccount | null {
    const answers = this.session.answers();
    const rail = text(answers['providerRail']) || text(answers['provider']);
    const phone = text(answers['phoneNumber']) || text(answers['msisdn']);
    if (!rail || !phone) {
      return null;
    }
    const alias = text(answers['accountAlias']);
    return {
      id: `linked-${rail}-${phone}`.toLowerCase(),
      name: alias || railName(rail),
      kind: 'WALLET',
      rail,
      msisdn: phone,
      maskedNumber: maskPhone(phone),
      description: `${railName(rail)} · ${maskPhone(phone)}`,
      balance: 0,
      currency: 'XOF',
      linked: true,
      debitable: true,
      note: 'Solde à jour après synchronisation'
    };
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

  private get driveOptions(): GatewayDriveOptions {
    return {
      announceCreation: true,
      onOtpPrompt: () => this.renderer?.clearPin(),
      onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
    };
  }

  private async showToast(message: string, color = 'danger'): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t(message),
      duration: 3200,
      color
    });
    await t.present();
  }
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** `ORANGE_MONEY` → `Orange Money` : le catalogue sert des codes de rail. */
function railName(rail: string): string {
  return rail
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

/** Même forme que les comptes de la liste : les quatre derniers chiffres. */
function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 4 ? `••• ${digits.slice(-4)}` : phone;
}
