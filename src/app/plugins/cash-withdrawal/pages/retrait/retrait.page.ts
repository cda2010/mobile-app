import { Component, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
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
import { ReplayDraftService } from '../../../../core/journey/replay-draft.service';
import { ProductCatalogService } from '../../../../core/catalog/product-catalog.service';
import { ClientAccountsService } from '../../../../core/accounts/client-accounts.service';
import { PayMethodResolverService } from '../../../../core/pay-method/pay-method-resolver.service';
import type { CatalogItem, CatalogSection } from '../../../../shell/presentation/display-kind';
import { CmCatalogSectionsComponent } from '../../../../shell/presentation/cm-catalog-sections.component';
import { CmJourneyBackButtonComponent } from '../../../../shell/presentation/cm-journey-back-button.component';
import { mapGatewayCatalogSection } from '../../../../shell/presentation/catalog-mapper';
import { P2JourneyRendererComponent } from '../../../../shared/components/p2-journey-renderer.component';
import { P2LoaderComponent } from '../../../../shared/components/p2-loader.component';
import type { JourneyStep } from '../../../../shared/models/payment.models';
import { CASH_OUT_FALLBACK_NAME, CASH_OUT_PRODUCT_CODE } from '../../product';

/** Rail wallet par défaut du casting CASH_OUT. */
const FALLBACK_SOURCE_RAIL = 'CORIS_MONEY';

/** Champ alimenté par la section présentation (`bindsTo`). */
const CHANNEL_BINDING = 'withdrawalChannel';

const DISPLAY_STEPS: JourneyStep[] = [
  { code: 'GATEWAY', type: 'GATEWAY_FORM', title: 'Saisie' },
  { code: 'PIN', type: 'PIN', title: 'Confirmation' },
  { code: 'RESULT', type: 'RESULT', title: 'Résultat' }
];

/** Canaux de repli si la présentation produit est absente. */
const FALLBACK_CHANNELS: CatalogItem[] = [
  {
    id: 'GAB',
    label: 'GAB',
    sub: 'Distributeur automatique',
    icon: 'cash-outline',
    meta: { code: 'GAB' }
  },
  {
    id: 'AGENT',
    label: 'Agent',
    sub: 'Code chez un agent',
    icon: 'storefront-outline',
    meta: { code: 'AGENT' }
  },
  {
    id: 'AGENCY',
    label: 'Agence',
    sub: 'Guichet agence',
    icon: 'business-outline',
    meta: { code: 'AGENCY' }
  }
];

/**
 * Retrait cash — produit payment-2 `CASH_OUT`.
 * Intro : canal seulement → parcours gateway (compte à débiter mid-flow, comme facturier).
 */
@Component({
  standalone: true,
  imports: [
    IonicModule,
    CmCatalogSectionsComponent,
    CmJourneyBackButtonComponent,
    P2JourneyRendererComponent,
    P2LoaderComponent,
    TranslatePipe
  ],
  templateUrl: './retrait.page.html',
  styleUrls: ['./retrait.page.scss']
})
export class RetraitPage implements OnInit, OnDestroy {
  @ViewChild('renderer') renderer?: P2JourneyRendererComponent;

  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly driver = inject(GatewayScreenDriverService);
  private readonly catalog = inject(ProductCatalogService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private readonly payMethods = inject(PayMethodResolverService);
  private readonly idempotency = inject(IdempotencyService);
  private readonly errors = inject(ErrorNormalizerService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly alerts = inject(AlertController);
  private readonly router = inject(Router);
  readonly session = inject(JourneySessionService);
  private readonly replayDrafts = inject(ReplayDraftService);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly started = signal(false);
  readonly productName = signal(CASH_OUT_FALLBACK_NAME);
  readonly sourceRail = signal(FALLBACK_SOURCE_RAIL);
  private readonly eligibleRails = signal<string[]>([]);

  private readonly channelSection = signal<CatalogSection | null>(null);
  readonly withdrawalChannel = signal<string | null>(null);

  readonly channelSections = computed<CatalogSection[]>(() => {
    const selectedId = this.withdrawalChannel();
    const section = this.channelSection();
    if (section) {
      return [{ ...section, selectedId }];
    }
    return [
      {
        id: 'withdrawal-channels',
        displayKind: 'ENTRY_GRID',
        title: 'Où retirer',
        bindsTo: CHANNEL_BINDING,
        items: FALLBACK_CHANNELS,
        selectedId
      }
    ];
  });

  readonly sourceAccounts = computed(() =>
    this.payMethods.eligibleDebitAccounts(this.eligibleRails())
  );

  readonly canStart = computed(() => !!this.withdrawalChannel() && !this.busy());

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
      const { attemptId } = this.idempotency.newAttempt();
      const journey = await this.catalog.journey(
        CASH_OUT_PRODUCT_CODE,
        DISPLAY_STEPS,
        CASH_OUT_FALLBACK_NAME
      );
      this.productName.set(journey.name);
      this.session.start(journey, attemptId);
      const product = await this.catalog.resolve(CASH_OUT_PRODUCT_CODE);
      this.eligibleRails.set(product?.sourceRails ?? []);
      await this.syncRailWithActiveAccount();
      await this.loadChannels();
      await this.applyReplayDraft();
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message);
    } finally {
      this.loading.set(false);
    }
  }

  /** Rejeu historique : canal + montant + réponses, puis démarrage auto. */
  private async applyReplayDraft(): Promise<void> {
    const draft = this.replayDrafts.consume(CASH_OUT_PRODUCT_CODE);
    if (!draft) return;

    const a = draft.answers;
    const channel =
      (typeof a['withdrawalChannel'] === 'string' && a['withdrawalChannel'].trim()) || null;
    if (channel) {
      this.withdrawalChannel.set(channel);
    }
    const provider =
      (typeof a['provider'] === 'string' && a['provider'].trim().toUpperCase()) ||
      (typeof a['sourceRail'] === 'string' && a['sourceRail'].trim().toUpperCase()) ||
      '';
    if (provider && (!this.eligibleRails().length || this.eligibleRails().includes(provider))) {
      this.sourceRail.set(provider);
    }
    this.session.patchAnswers({ ...a });
    if (this.withdrawalChannel()) {
      await this.start();
    }
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.loading() || this.started()) return;
    await this.syncRailWithActiveAccount();
    await this.applyReplayDraft();
  }

  ngOnDestroy(): void {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.reset();
  }

  abandonJourney(): void {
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

  private async loadChannels(): Promise<void> {
    try {
      const layout = await firstValueFrom(this.api.getProductCatalog(CASH_OUT_PRODUCT_CODE));
      const section = (layout.sections || []).find(
        (s) => s.bindsTo === CHANNEL_BINDING && (s.items?.length ?? 0) > 0
      );
      if (section) {
        this.channelSection.set(mapGatewayCatalogSection(section));
        const first = section.items![0];
        this.withdrawalChannel.set(String(first.meta?.['code'] ?? first.id));
        return;
      }
    } catch {
      /* fallback local */
    }
    this.channelSection.set(null);
    this.withdrawalChannel.set(FALLBACK_CHANNELS[0].id);
  }

  private async syncRailWithActiveAccount(): Promise<void> {
    const rail = await this.catalog.resolveSourceRail(
      CASH_OUT_PRODUCT_CODE,
      this.clientAccounts.active()?.rail
    );
    this.sourceRail.set(rail || FALLBACK_SOURCE_RAIL);
  }

  selectChannelItem(item: CatalogItem): void {
    this.withdrawalChannel.set(String(item.meta?.['code'] ?? item.id));
  }

  async start(): Promise<void> {
    const channel = this.withdrawalChannel();
    const attemptId = this.session.attemptId();
    if (!channel || !attemptId) return;

    this.busy.set(true);
    try {
      await this.clientAccounts.reload();
      await this.syncRailWithActiveAccount();
      const prior = this.session.answers();
      const amountRaw = prior['amount'];
      const amount =
        typeof amountRaw === 'number'
          ? amountRaw
          : typeof amountRaw === 'string' && amountRaw.trim()
            ? Number(amountRaw)
            : undefined;
      const screen = await firstValueFrom(
        this.api.startProduct(CASH_OUT_PRODUCT_CODE, {
          provider: this.sourceRail(),
          withdrawalChannel: channel,
          currency: 'XOF',
          customerReference: `MOB-CO-${Date.now()}`,
          idempotencyKey: this.idempotency.keyFor(attemptId),
          ...(Number.isFinite(amount) && (amount as number) > 0 ? { amount: amount as number } : {})
        })
      );
      this.session.patchAnswers({
        ...prior,
        productName: this.productName(),
        withdrawalChannel: channel,
        ...this.clientAccounts.gatewaySourceDefaults(this.sourceRail())
      });
      this.started.set(true);
      this.driver.clearHistory();
      await this.driver.drive(screen, this.driveOptions);
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message || 'Retrait impossible à démarrer');
      this.started.set(false);
    } finally {
      this.busy.set(false);
    }
  }

  async onGatewayFormSubmit(values: Record<string, unknown>): Promise<void> {
    this.session.patchAnswers(values);
    await this.send('SUBMIT_FORM', values, 'Validation échouée');
  }

  async onSourceAccountChange(accountId: string): Promise<void> {
    const account = this.clientAccounts.byId(accountId);
    if (!account) return;

    const rail = account.rail.trim().toUpperCase();
    if (rail === this.sourceRail()) {
      this.clientAccounts.select(accountId);
      this.applySourceDefaults();
      return;
    }

    if (!(await this.confirmRailChange(account.name))) return;
    this.clientAccounts.select(accountId);
    await this.restartOnRail(rail);
  }

  async onConfirmOtp(otp: string): Promise<void> {
    await this.send('SUBMIT_OTP', { otp }, 'Code refusé');
  }

  async onDone(): Promise<void> {
    this.driver.stopPolling();
    await this.router.navigateByUrl('/tabs/home');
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

  private applySourceDefaults(): void {
    const defaults = this.clientAccounts.gatewaySourceDefaults(this.sourceRail());
    this.session.patchAnswers(defaults);
    this.renderer?.applyGatewayDefaults(defaults);
  }

  private async confirmRailChange(accountName: string): Promise<boolean> {
    const alert = await this.alerts.create({
      header: this.i18n.t('Changer de compte à débiter'),
      message: this.i18n.t(
        `Débiter « ${accountName} » passe par un autre réseau : le transfert va repartir de la première étape, avec ce qui est déjà saisi.`
      ),
      buttons: [
        { text: this.i18n.t('Annuler'), role: 'cancel' },
        { text: this.i18n.t('Continuer'), role: 'confirm' }
      ]
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }

  private async restartOnRail(rail: string): Promise<void> {
    const carried = { ...this.session.answers() };
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.started.set(false);
    this.sourceRail.set(rail);

    const { attemptId } = this.idempotency.newAttempt();
    const journey = await this.catalog.journey(
      CASH_OUT_PRODUCT_CODE,
      DISPLAY_STEPS,
      CASH_OUT_FALLBACK_NAME
    );
    this.session.start(journey, attemptId);
    this.session.patchAnswers(carried);
    await this.start();
  }

  private get driveOptions(): GatewayDriveOptions {
    return {
      announceCreation: true,
      onOtpPrompt: () => this.renderer?.clearPin(),
      onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
    };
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
