import { Component, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
import { AuthService } from '../../../../core/auth/auth.service';
import { formatFcfa } from '../../../../core/coris-data/format';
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
import { ClientAccountsService } from '../../../../core/accounts/client-accounts.service';
import type { ClientAccountView } from '../../../../core/accounts/client-account.model';
import { CmCatalogSectionsComponent } from '../../../../shell/presentation/cm-catalog-sections.component';
import { CmDebitAccountCardComponent } from '../../../../shell/presentation/cm-debit-account-card.component';
import { CmJourneyBackButtonComponent } from '../../../../shell/presentation/cm-journey-back-button.component';
import { mapGatewayCatalogSection } from '../../../../shell/presentation/catalog-mapper';
import type { CatalogItem, CatalogSection } from '../../../../shell/presentation/display-kind';
import { P2JourneyRendererComponent } from '../../../../shared/components/p2-journey-renderer.component';
import { P2LoaderComponent } from '../../../../shared/components/p2-loader.component';
import type {
  GatewayCatalogItem,
  GatewayTransferDestination
} from '../../../../shared/models/gateway.models';
import type { JourneyStep } from '../../../../shared/models/payment.models';
import { RTGS_FALLBACK_NAME, RTGS_PRODUCT_CODE } from '../../product';

/** Rail banque par défaut du casting RTGS. */
const FALLBACK_SOURCE_RAIL = 'CORIS_BANK';

const DESTINATION_BINDING = 'destinationProvider';

const DISPLAY_STEPS: JourneyStep[] = [
  { code: 'GATEWAY', type: 'GATEWAY_FORM', title: 'Saisie' },
  { code: 'PIN', type: 'PIN', title: 'Confirmation' },
  { code: 'RESULT', type: 'RESULT', title: 'Résultat' }
];

function toDestination(item: GatewayCatalogItem): GatewayTransferDestination {
  const meta = item.meta ?? {};
  const num = (v: unknown): number | null => (typeof v === 'number' ? v : Number(v) || null);
  return {
    code: String(meta['code'] ?? item.id),
    name: item.label,
    participantKind: typeof meta['participantKind'] === 'string' ? meta['participantKind'] : null,
    canEmit: meta['canEmit'] !== false,
    canReceive: meta['canReceive'] !== false,
    minAmount: num(meta['minAmount']),
    maxAmount: num(meta['maxAmount'])
  };
}

function isBankDestination(d: GatewayTransferDestination): boolean {
  const kind = String(d.participantKind || '').toUpperCase();
  if (!kind) {
    // Sans nature : on conserve (présentation casting / codes banque).
    return true;
  }
  return kind === 'BANK' || kind === 'BANQUE';
}

/**
 * RTGS — produit payment-2 `RTGS`.
 * Intro : compte à débiter + banque destinataire, puis parcours gateway.
 */
@Component({
  standalone: true,
  imports: [
    IonicModule,
    CmCatalogSectionsComponent,
    CmDebitAccountCardComponent,
    CmJourneyBackButtonComponent,
    P2JourneyRendererComponent,
    P2LoaderComponent,
    TranslatePipe
  ],
  templateUrl: './rtgs-home.page.html',
  styleUrls: ['./rtgs-home.page.scss']
})
export class RtgsHomePage implements OnInit, OnDestroy {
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
  private readonly alerts = inject(AlertController);
  private readonly router = inject(Router);
  readonly session = inject(JourneySessionService);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly started = signal(false);
  readonly destinations = signal<GatewayTransferDestination[]>([]);
  readonly destination = signal<GatewayTransferDestination | null>(null);
  private readonly destinationSection = signal<CatalogSection | null>(null);

  readonly destinationSections = computed<CatalogSection[]>(() => {
    const selectedId = this.destination()?.code ?? null;
    const section = this.destinationSection();
    if (section) {
      return [{ ...section, selectedId }];
    }
    return [
      {
        id: 'destinations',
        displayKind: 'LEAF_LIST',
        title: 'Banque destinataire',
        items: this.destinations().map((d) => ({
          id: d.code,
          label: d.name || d.code,
          sub: 'Compte bancaire',
          icon: 'business-outline',
          meta: { code: d.code }
        })),
        selectedId
      }
    ];
  });

  readonly productName = signal(RTGS_FALLBACK_NAME);
  readonly sourceRail = signal(FALLBACK_SOURCE_RAIL);
  private readonly eligibleRails = signal<string[]>([]);

  readonly sourceAccounts = computed(() => {
    const rails = this.eligibleRails();
    return this.clientAccounts
      .debitable()
      .filter((a) => !rails.length || rails.includes(a.rail.trim().toUpperCase()));
  });

  readonly debitAccount = computed<ClientAccountView | null>(() => {
    const active = this.clientAccounts.active();
    const candidates = this.sourceAccounts();
    if (active && candidates.some((a) => a.id === active.id)) {
      return active;
    }
    return candidates[0] ?? active;
  });

  readonly minAmount = computed(() => {
    const fromDest = Number(this.destination()?.minAmount ?? 0) || 0;
    return fromDest > 0 ? fromDest : 1_000_000;
  });
  readonly maxAmount = computed(() => Number(this.destination()?.maxAmount ?? 0) || 0);

  readonly canStart = computed(() => !!this.destination() && !this.busy());

  readonly limitsLabel = computed(() => {
    const min = this.minAmount();
    const max = this.maxAmount();
    if (!min && !max) {
      return this.i18n.t('Minimum 1 000 000 FCFA · cut-off jours ouvrés');
    }
    const between = this.i18n.t('Entre');
    const and = this.i18n.t('et');
    if (max) {
      return `${between} ${formatFcfa(min)} ${and} ${formatFcfa(max)}`;
    }
    return `${this.i18n.t('Minimum 1 000 000 FCFA · cut-off jours ouvrés')} · ≥ ${formatFcfa(min)}`;
  });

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
        RTGS_PRODUCT_CODE,
        DISPLAY_STEPS,
        RTGS_FALLBACK_NAME
      );
      this.productName.set(journey.name);
      this.session.start(journey, attemptId);
      const product = await this.catalog.resolve(RTGS_PRODUCT_CODE);
      this.eligibleRails.set(product?.sourceRails ?? []);
      await this.syncRailWithActiveAccount();
      const receivers = await this.loadDestinations();
      this.destinations.set(receivers);
      this.destination.set(
        receivers.find((d) => d.code === this.sourceRail()) ||
          receivers.find((d) => d.code === FALLBACK_SOURCE_RAIL) ||
          receivers[0] ||
          null
      );
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message);
    } finally {
      this.loading.set(false);
    }
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.loading() || this.started()) return;
    await this.syncRailWithActiveAccount();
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

  private async loadDestinations(): Promise<GatewayTransferDestination[]> {
    const layout = await firstValueFrom(this.api.getProductCatalog(RTGS_PRODUCT_CODE));
    const section = (layout.sections || []).find(
      (s) => s.bindsTo === DESTINATION_BINDING && (s.items?.length ?? 0) > 0
    );
    if (section) {
      const bankItems = (section.items || []).filter((it) => isBankDestination(toDestination(it)));
      if (bankItems.length) {
        this.destinationSection.set(
          mapGatewayCatalogSection({ ...section, items: bankItems })
        );
        return bankItems.map(toDestination);
      }
    }

    this.destinationSection.set(null);
    const all = await firstValueFrom(this.api.listTransferDestinations());
    return all.filter((d) => d.canReceive !== false && isBankDestination(d));
  }

  private async syncRailWithActiveAccount(): Promise<void> {
    const rail = await this.catalog.resolveSourceRail(
      RTGS_PRODUCT_CODE,
      this.clientAccounts.active()?.rail
    );
    this.sourceRail.set(rail || FALLBACK_SOURCE_RAIL);
  }

  async onDebitAccountPicked(accountId: string): Promise<void> {
    this.clientAccounts.select(accountId);
    await this.syncRailWithActiveAccount();
  }

  selectDestinationItem(item: CatalogItem): void {
    const code = String(item.meta?.['code'] ?? item.id);
    const found = this.destinations().find((d) => d.code === code);
    if (found) {
      this.destination.set(found);
    }
  }

  async start(): Promise<void> {
    const dest = this.destination();
    const attemptId = this.session.attemptId();
    if (!dest || !attemptId) return;

    this.busy.set(true);
    try {
      const screen = await firstValueFrom(
        this.api.startProduct(RTGS_PRODUCT_CODE, {
          provider: this.sourceRail(),
          destinationProvider: dest.code,
          currency: 'XOF',
          customerReference: `MOB-RTGS-${Date.now()}`,
          idempotencyKey: this.idempotency.keyFor(attemptId)
        })
      );
      this.session.patchAnswers({
        productName: this.productName(),
        destinationName: dest.name || dest.code,
        ...this.clientAccounts.gatewaySourceDefaults(this.sourceRail())
      });
      this.started.set(true);
      this.driver.clearHistory();
      await this.driver.drive(screen, this.driveOptions);
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message || 'RTGS impossible à démarrer');
      this.started.set(false);
    } finally {
      this.busy.set(false);
    }
  }

  async onGatewayFormSubmit(values: Record<string, unknown>): Promise<void> {
    this.session.patchAnswers(values);
    this.rememberBeneficiary(values);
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
      RTGS_PRODUCT_CODE,
      DISPLAY_STEPS,
      RTGS_FALLBACK_NAME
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

  private rememberBeneficiary(values: Record<string, unknown>): void {
    const beneficiary = values['destAccount'] ?? values['destPhone'] ?? values['beneficiaryAccount'];
    if (typeof beneficiary === 'string' && beneficiary.trim()) {
      this.session.patchAnswers({ beneficiaryName: beneficiary.trim() });
    }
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
