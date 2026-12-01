import { Component, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import type { IntegrationScreen } from '@payment2/gateway-core';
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
import { ReplayDraftService } from '../../../../core/journey/replay-draft.service';
import { ProductCatalogService } from '../../../../core/catalog/product-catalog.service';
import { ClientAccountsService } from '../../../../core/accounts/client-accounts.service';
import type { ClientAccountView } from '../../../../core/accounts/client-account.model';
import { FirstOpTutorialService } from '../../../../shell/first-op-tutorial/first-op-tutorial.service';
import { CmCatalogSectionsComponent } from '../../../../shell/presentation/cm-catalog-sections.component';
import { CmDebitAccountCardComponent } from '../../../../shell/presentation/cm-debit-account-card.component';
import { CmJourneyBackButtonComponent } from '../../../../shell/presentation/cm-journey-back-button.component';
import { mapGatewayCatalogSection } from '../../../../shell/presentation/catalog-mapper';
import type { CatalogItem, CatalogSection } from '../../../../shell/presentation/display-kind';
import { P2JourneyRendererComponent } from '../../../../shared/components/p2-journey-renderer.component';
import { P2LoaderComponent } from '../../../../shared/components/p2-loader.component';
import {
  fieldsFromIntegrationScreen,
  hiddenDefaultsFromIntegrationScreen
} from '../../../../shared/models/gateway-form.mapper';
import type {
  GatewayCatalogItem,
  GatewayTransferDestination
} from '../../../../shared/models/gateway.models';
import type { JourneyStep } from '../../../../shared/models/payment.models';
import { TRANSFER_FALLBACK_NAME, TRANSFER_PRODUCT_CODE } from '../../product';

/**
 * Rail émetteur de repli, si le catalogue est injoignable et que le client n'a
 * aucun compte : le wallet est le rail par défaut du produit côté payment-2.
 */
const FALLBACK_SOURCE_RAIL = '0011';

/**
 * Champs que les sections de présentation alimentent. payment-2 déclare ces
 * `bindsTo` : la page reconnaît chaque section par son rôle, pas par son id.
 */
const DESTINATION_BINDING = 'destinationProvider';
const BENEFICIARY_BINDING = 'beneficiaryId';
/** Bénéficiaire local : un autre compte du client, pas une fiche du carnet. */
const SELF_BENEFICIARY_PREFIX = 'self:';

/** Item de présentation → destination, les bornes voyageant dans `meta`. */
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

/** Bénéficiaire retenu depuis la section TRANSFER_BENEFICIARIES. */
interface SelectedBeneficiary {
  id: string;
  label: string;
  destinationProvider: string;
  phone?: string;
  accountNumber?: string;
}

function toBeneficiary(item: CatalogItem): SelectedBeneficiary {
  const meta = item.meta ?? {};
  const str = (k: string): string | undefined => {
    const v = meta[k];
    return typeof v === 'string' && v.trim() ? v.trim() : undefined;
  };
  return {
    id: item.id,
    label: item.label,
    destinationProvider: str('destinationProvider') || '',
    phone: str('phone') || str('destPhone'),
    accountNumber: str('accountNumber') || str('destAccount')
  };
}

/**
 * Emplacements d'affichage, pas des étapes métier : le produit compte treize
 * étapes côté payment-2, mais elles arrivent toutes en `IntegrationScreen` que
 * le renderer place dans l'une de ces trois surfaces.
 */
const DISPLAY_STEPS: JourneyStep[] = [
  { code: 'GATEWAY', type: 'GATEWAY_FORM', title: 'Saisie' },
  { code: 'PIN', type: 'PIN', title: 'Confirmation' },
  { code: 'RESULT', type: 'RESULT', title: 'Résultat' }
];

/**
 * Transfert — piloté par le produit payment-2 désigné par `TRANSFER_PRODUCT_CODE`.
 *
 * Le plugin n'apporte que ce code et les surfaces de rendu ci-dessus : le nom
 * affiché et le `journeyCode` sont lus dans le catalogue, et le déroulé
 * (destinataire, montant, compte à débiter, récapitulatif, code) est décrit par
 * le gateway puis rendu par `p2-journey-renderer`.
 *
 * L'app ne choisit que la destination avant d'ouvrir le parcours, car elle
 * détermine le formulaire destinataire servi.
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
  templateUrl: './transfer-home.page.html',
  styleUrls: ['./transfer-home.page.scss']
})
export class TransferHomePage implements OnInit, OnDestroy {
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
  private readonly route = inject(ActivatedRoute);
  readonly session = inject(JourneySessionService);
  private readonly replayDrafts = inject(ReplayDraftService);
  private readonly firstOp = inject(FirstOpTutorialService);

  readonly loading = signal(true);
  readonly busy = signal(false);
  /** Vrai dès que le paiement existe côté payment-2 : le parcours prend la main. */
  readonly started = signal(false);
  readonly destinations = signal<GatewayTransferDestination[]>([]);
  readonly destination = signal<GatewayTransferDestination | null>(null);
  readonly beneficiary = signal<SelectedBeneficiary | null>(null);
  /** Le formulaire destinataire a déjà été envoyé pour ce paiement. */
  private selfDestinationSent = false;

  /** Sections de présentation servies par le produit, absentes en mode repli. */
  private readonly destinationSection = signal<CatalogSection | null>(null);
  private readonly beneficiarySection = signal<CatalogSection | null>(null);

  /** Carnet bénéficiaires (SHORTCUT_SLIDE) — vide si la section n'est pas hydratée. */
  readonly beneficiarySections = computed<CatalogSection[]>(() => {
    const section = this.beneficiarySection();
    if (!section) return [];
    return [{ ...section, selectedId: this.beneficiary()?.id ?? null }];
  });

  /**
   * Sections destination : celle du produit si elle existe, sinon une liste
   * verticale composée localement. Le choix courant y est injecté pour que le
   * presenter marque la carte retenue.
   */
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
        title: 'Destination',
        items: this.destinations().map((d) => ({
          id: d.code,
          label: d.name || d.code,
          sub: d.participantKind === 'BANK' ? 'Compte bancaire' : 'Wallet',
          icon: d.participantKind === 'BANK' ? 'business-outline' : 'wallet-outline',
          meta: { code: d.code }
        })),
        selectedId
      }
    ];
  });
  /** Nom publié par le catalogue payment-2 — repli plugin hors ligne. */
  readonly productName = signal(TRANSFER_FALLBACK_NAME);

  /**
   * Rail du compte que le client a choisi, retenu s'il figure parmi les
   * émetteurs déclarés au casting. Il fixe le `provider` du paiement, donc le
   * formulaire émetteur que payment-2 servira.
   */
  readonly sourceRail = signal(FALLBACK_SOURCE_RAIL);

  /** Rails que le casting du produit accepte comme émetteurs. */
  private readonly eligibleRails = signal<string[]>([]);

  /**
   * Comptes proposables au débit : tous les comptes débitables dont le rail est
   * accepté par le produit. Ceux d'un autre rail que le paiement en cours
   * imposent de le recréer, ce que la page demande à confirmer.
   */
  readonly sourceAccounts = computed(() => {
    const rails = this.eligibleRails();
    return this.clientAccounts
      .debitable()
      .filter((a) => !rails.length || rails.includes(a.rail.trim().toUpperCase()));
  });

  /**
   * Compte qui sera débité : celui choisi à l'accueil dès qu'il est éligible au
   * produit, sinon le premier candidat. C'est le même arbitrage que
   * `gatewaySourceDefaults`, affiché avant de lancer le paiement.
   */
  readonly debitAccount = computed<ClientAccountView | null>(() => {
    const active = this.clientAccounts.active();
    const candidates = this.sourceAccounts();
    if (active && candidates.some((a) => a.id === active.id)) {
      return active;
    }
    return candidates[0] ?? active;
  });

  readonly minAmount = computed(() => Number(this.destination()?.minAmount ?? 0) || 0);
  readonly maxAmount = computed(() => Number(this.destination()?.maxAmount ?? 0) || 0);

  readonly canStart = computed(() => !!this.destination() && !this.busy());

  /**
   * Autres comptes du client, sur un rail que le produit accepte en réception.
   * Le compte déjà choisi au débit n'y figure pas : on ne se vire pas à soi
   * sur le même numéro.
   */
  readonly ownDestinationAccounts = computed(() => {
    const debitId = this.debitAccount()?.id;
    const rails = new Set(
      this.destinations()
        .filter((d) => d.canReceive !== false)
        .map((d) => d.code)
    );
    return this.clientAccounts.accounts().filter((account) => {
      if (!account.number || account.id === debitId) return false;
      return rails.has(account.rail.trim().toUpperCase());
    });
  });

  readonly ownDestinationSections = computed<CatalogSection[]>(() => {
    const accounts = this.ownDestinationAccounts();
    if (!accounts.length) return [];
    const selected = this.beneficiary();
    const selectedId = selected?.id.startsWith(SELF_BENEFICIARY_PREFIX)
      ? selected.id.slice(SELF_BENEFICIARY_PREFIX.length)
      : null;
    return [
      {
        id: 'self',
        displayKind: 'SHORTCUT_SLIDE',
        title: 'Vers moi-même',
        items: accounts.map((account) => ({
          id: account.id,
          label: account.name,
          sub: account.maskedNumber || account.number,
          icon: account.icon,
          meta: { rail: account.rail }
        })),
        selectedId
      }
    ];
  });

  /** Bornes annoncées par le participant choisi, saisie du montant faite plus loin. */
  readonly limitsLabel = computed(() => {
    const min = this.minAmount();
    const max = this.maxAmount();
    if (!min && !max) return '';
    const between = this.i18n.t('Entre');
    const and = this.i18n.t('et');
    return `${between} ${formatFcfa(min)} ${and} ${formatFcfa(max)}`;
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
        TRANSFER_PRODUCT_CODE,
        DISPLAY_STEPS,
        TRANSFER_FALLBACK_NAME
      );
      this.productName.set(journey.name);
      this.session.start(journey, attemptId);
      const product = await this.catalog.resolve(TRANSFER_PRODUCT_CODE);
      this.eligibleRails.set(product?.sourceRails ?? []);
      await this.syncRailWithActiveAccount();
      const receivers = await this.loadDestinations();
      this.destinations.set(receivers);
      // Destination proposée : le rail de l'émetteur quand il peut recevoir —
      // wallet à wallet, le cas courant —, sinon le wallet, sinon le premier.
      this.destination.set(
        receivers.find((d) => d.code === this.sourceRail()) ||
          receivers.find((d) => d.code === FALLBACK_SOURCE_RAIL) ||
          receivers[0] ||
          null
      );
      this.applyBeneficiaryQuery();
      await this.applyReplayDraft();
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message);
    } finally {
      this.loading.set(false);
      if (!this.started()) {
        queueMicrotask(() => this.firstOp.maybeStart('transfer'));
      }
    }
  }

  /** Onglet monté en cache : relance possible après reset Profil. */
  ionViewDidEnter(): void {
    if (!this.loading() && !this.started()) {
      this.firstOp.maybeStart('transfer');
    }
  }

  /**
   * L'onglet reste monté entre deux visites : sans ce rappel, un changement de
   * compte fait à l'accueil après la première ouverture ne serait jamais vu.
   * Tant que le paiement n'existe pas, l'émetteur suit donc le compte actif.
   */
  async ionViewWillEnter(): Promise<void> {
    if (this.loading() || this.started()) return;
    await this.syncRailWithActiveAccount();
    // Onglet monté en cache : un rejeu depuis l'historique n'a pas rejoué ngOnInit.
    await this.applyReplayDraft();
  }

  ngOnDestroy(): void {
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.reset();
  }

  /** Retour depuis le 1er écran gateway → écran intro (canal / destination). */
  abandonJourney(): void {
    this.selfDestinationSent = false;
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

  /**
   * Présentation du produit ACCOUNT_TRANSFER.
   *
   * payment-2 décrit les sections (bénéficiaires, destinations) et leur
   * `displayKind`. Sans présentation, on retombe sur l'endpoint historique
   * pour les destinations et une liste verticale.
   */
  private async loadDestinations(): Promise<GatewayTransferDestination[]> {
    const layout = await firstValueFrom(this.api.getProductCatalog(TRANSFER_PRODUCT_CODE));
    const sections = layout.sections || [];

    const beneficiaries = sections.find(
      (s) => s.bindsTo === BENEFICIARY_BINDING && (s.items?.length ?? 0) > 0
    );
    this.beneficiarySection.set(
      beneficiaries ? mapGatewayCatalogSection(beneficiaries) : null
    );

    const section = sections.find(
      (s) => s.bindsTo === DESTINATION_BINDING && (s.items?.length ?? 0) > 0
    );
    if (section) {
      this.destinationSection.set(mapGatewayCatalogSection(section));
      return (section.items || []).map(toDestination);
    }

    this.destinationSection.set(null);
    const all = await firstValueFrom(this.api.listTransferDestinations());
    const receivers = all.filter((d) => d.canReceive !== false);
    if (receivers.length) return receivers;

    const product = await this.catalog.resolve(TRANSFER_PRODUCT_CODE);
    const seen = new Set<string>();
    return (product?.destinationRails ?? [])
      .map((code) => code.trim().toUpperCase())
      .filter((code) => {
        if (seen.has(code)) return false;
        seen.add(code);
        return true;
      })
      .map((code) => ({
        code,
        name: code === '0011' ? 'Coris Money' : code === '0004' ? 'Coris Banque' : code,
        participantKind: code === '0004' ? 'BANK' : 'WALLET',
        canEmit: true,
        canReceive: true,
        minAmount: null,
        maxAmount: null
      }));
  }

  /**
   * Deep-link depuis le plugin Mes bénéficiaires
   * (`/tabs/transfer?beneficiaryId=…&destinationProvider=…`).
   */
  private applyBeneficiaryQuery(): void {
    const q = this.route.snapshot.queryParamMap;
    const id = q.get('beneficiaryId')?.trim();
    if (!id) return;
    const section = this.beneficiarySection();
    const item = section?.items.find((it) => it.id === id);
    if (item) {
      this.selectBeneficiaryItem(item);
      return;
    }
    const provider = q.get('destinationProvider')?.trim();
    if (provider) {
      const found = this.destinations().find((d) => d.code === provider);
      if (found) this.destination.set(found);
    }
  }

  /**
   * Rejeu historique : destination + bénéficiaire + toutes les réponses métier,
   * puis démarrage automatique pour que chaque étape gateway soit préremplie.
   */
  private async applyReplayDraft(): Promise<void> {
    const draft = this.replayDrafts.consume(TRANSFER_PRODUCT_CODE);
    if (!draft) return;

    const a = draft.answers;
    const text = (k: string): string | undefined => {
      const v = a[k];
      return typeof v === 'string' && v.trim() ? v.trim() : undefined;
    };

    const destCode = text('destinationProvider');
    if (destCode) {
      const found = this.destinations().find((d) => d.code === destCode);
      if (found) this.destination.set(found);
    }

    const provider = (text('provider') || text('sourceRail') || '').toUpperCase();
    if (provider && (!this.eligibleRails().length || this.eligibleRails().includes(provider))) {
      this.sourceRail.set(provider);
    }

    const beneficiaryId = text('beneficiaryId');
    if (beneficiaryId) {
      const section = this.beneficiarySection();
      const item = section?.items.find((it) => it.id === beneficiaryId);
      if (item) {
        this.selectBeneficiaryItem(item);
      } else {
        this.beneficiary.set({
          id: beneficiaryId,
          label: text('beneficiaryName') || text('destinationName') || 'Bénéficiaire',
          destinationProvider: destCode || this.destination()?.code || '',
          phone: text('destPhone') || text('phoneNumber'),
          accountNumber: text('destAccount') || text('accountNumber')
        });
      }
    } else if (text('destPhone') || text('beneficiaryName') || text('destAccount')) {
      this.beneficiary.set({
        id: 'replay',
        label: text('beneficiaryName') || text('destinationName') || text('destPhone') || 'Bénéficiaire',
        destinationProvider: destCode || this.destination()?.code || '',
        phone: text('destPhone') || text('phoneNumber'),
        accountNumber: text('destAccount') || text('accountNumber')
      });
    }

    this.session.patchAnswers({ ...a });

    if (this.destination()) {
      await this.start();
    }
  }

  /** Aligne le rail émetteur sur le compte actif, filtré par le casting produit. */
  private async syncRailWithActiveAccount(): Promise<void> {
    const rail = await this.catalog.resolveSourceRail(
      TRANSFER_PRODUCT_CODE,
      this.clientAccounts.active()?.rail
    );
    this.sourceRail.set(rail || FALLBACK_SOURCE_RAIL);
  }

  /**
   * Changement de compte avant le lancement : rien n'existe encore côté
   * payment-2, il suffit de retenir le choix et de réaligner le rail.
   */
  async onDebitAccountPicked(accountId: string): Promise<void> {
    this.clientAccounts.select(accountId);
    const self = this.beneficiary();
    if (self?.id === `${SELF_BENEFICIARY_PREFIX}${accountId}`) {
      this.beneficiary.set(null);
    }
    await this.syncRailWithActiveAccount();
  }

  /** Un autre compte du client devient le destinataire, sur son propre rail. */
  selectOwnAccount(item: CatalogItem): void {
    const account = this.ownDestinationAccounts().find((a) => a.id === item.id);
    if (!account?.number) return;
    const rail = account.rail.trim().toUpperCase();
    const found = this.destinations().find((d) => d.code === rail);
    if (found) {
      this.destination.set(found);
    }
    this.beneficiary.set({
      id: `${SELF_BENEFICIARY_PREFIX}${account.id}`,
      label: account.name,
      destinationProvider: found?.code || rail,
      accountNumber: account.number,
      phone: selfPhone(account.msisdn)
    });
  }

  /**
   * Bénéficiaire du carnet → destination + préremplissage téléphone / compte.
   * Le rail destination vient de `meta.destinationProvider`.
   */
  selectBeneficiaryItem(item: CatalogItem): void {
    const selected = toBeneficiary(item);
    this.beneficiary.set(selected);
    if (selected.destinationProvider) {
      const found = this.destinations().find((d) => d.code === selected.destinationProvider);
      if (found) {
        this.destination.set(found);
      }
    }
  }

  /** Item choisi dans la section destination → rail du paiement. */
  selectDestinationItem(item: CatalogItem): void {
    const code = String(item.meta?.['code'] ?? item.id);
    const found = this.destinations().find((d) => d.code === code);
    if (found) {
      this.destination.set(found);
      const current = this.beneficiary();
      if (current && current.destinationProvider !== code) {
        this.beneficiary.set(null);
      }
    }
  }

  /** Crée le paiement puis laisse le gateway dérouler ses écrans. */
  async start(): Promise<void> {
    const dest = this.destination();
    const attemptId = this.session.attemptId();
    if (!dest || !attemptId) return;

    this.selfDestinationSent = false;
    this.busy.set(true);
    try {
      const prior = this.session.answers();
      const amountRaw = prior['amount'];
      const amount =
        typeof amountRaw === 'number'
          ? amountRaw
          : typeof amountRaw === 'string' && amountRaw.trim()
            ? Number(amountRaw)
            : undefined;
      const b = this.beneficiary();
      const destPhone = b?.phone || (typeof prior['destPhone'] === 'string' ? prior['destPhone'] : undefined);
      const screen = await firstValueFrom(
        this.api.startProduct(TRANSFER_PRODUCT_CODE, {
          provider: this.sourceRail(),
          destinationProvider: dest.code,
          destRail: dest.code,
          currency: 'XOF',
          customerReference: `MOB-TRF-${Date.now()}`,
          idempotencyKey: this.idempotency.keyFor(attemptId),
          ...(Number.isFinite(amount) && (amount as number) > 0 ? { amount: amount as number } : {}),
          ...(destPhone ? { phoneNumber: destPhone } : {}),
          ...(b?.accountNumber ? { destAccount: b.accountNumber } : {}),
          ...(b?.id && !isLocalBeneficiary(b.id) ? { beneficiaryId: b.id } : {}),
          ...(b?.label ? { beneficiaryName: b.label } : {}),
          ...(destPhone ? { destPhone } : {})
        })
      );
      this.session.patchAnswers({
        ...prior,
        productName: this.productName(),
        destinationName: b?.label || dest.name || dest.code,
        destinationProvider: dest.code,
        destRail: dest.code,
        ...(b?.id && !isLocalBeneficiary(b.id) ? { beneficiaryId: b.id } : {}),
        ...(b?.label ? { beneficiaryName: b.label } : {}),
        ...(b?.phone ? { destPhone: b.phone } : {}),
        ...(b?.accountNumber ? { destAccount: b.accountNumber } : {}),
        // Préremplit les champs de l'étape SELECT_SOURCE_ACCOUNT : payment-2
        // décrit les champs, le client fournit les valeurs plutôt que de retaper
        // son numéro de compte.
        ...this.clientAccounts.gatewaySourceDefaults(this.sourceRail())
      });
      this.started.set(true);
      this.driver.clearHistory();
      await this.driver.drive(screen, this.driveOptions);
    } catch (e) {
      await this.showToast(this.errors.normalize(e).message || 'Transfert impossible à démarrer');
      this.started.set(false);
    } finally {
      this.busy.set(false);
    }
  }

  /**
   * On ne renvoie que les valeurs de l'écran courant : le backend garde le
   * contexte du paiement, et réinjecter toutes les réponses risquerait d'écraser
   * le téléphone de l'émetteur par celui du destinataire.
   */
  async onGatewayFormSubmit(values: Record<string, unknown>): Promise<void> {
    this.session.patchAnswers(values);
    this.rememberBeneficiary(values);
    await this.send('SUBMIT_FORM', values, 'Validation échouée');
  }

  /**
   * Changement de compte à débiter en cours de parcours.
   *
   * Sur le même rail, rien à demander à payment-2 : seules les valeurs
   * proposées changent. Sur un autre rail, le paiement doit être recréé — le
   * `provider` est fixé à sa création et commande le formulaire émetteur servi —
   * donc on le fait confirmer avant.
   */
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

  /** Propose les valeurs du compte actif à l'étape émetteur, écran compris. */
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

  /**
   * Recrée le paiement sur un autre rail émetteur. Les réponses déjà données
   * (destinataire, montant) sont reportées : le gateway resert ses premiers
   * écrans, mais préremplis, donc le client ne retape rien.
   */
  private async restartOnRail(rail: string): Promise<void> {
    const carried = { ...this.session.answers() };
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.started.set(false);
    this.sourceRail.set(rail);

    const { attemptId } = this.idempotency.newAttempt();
    const journey = await this.catalog.journey(
      TRANSFER_PRODUCT_CODE,
      DISPLAY_STEPS,
      TRANSFER_FALLBACK_NAME
    );
    this.session.start(journey, attemptId);
    this.session.patchAnswers(carried);
    // La destination choisie ne bouge pas : seul le compte débité change.
    await this.start();
  }

  private get driveOptions(): GatewayDriveOptions {
    return {
      announceCreation: true,
      prefillSubmit: (screen) => this.selfDestinationValues(screen),
      onOtpPrompt: () => this.renderer?.clearPin(),
      onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
    };
  }

  /**
   * Le réseau (et, vers soi-même, le compte) est déjà choisi à l'accueil.
   * Si l'écran gateway ne redemande que ces valeurs, on les renvoie sans
   * réafficher une saisie vide.
   */
  private selfDestinationValues(
    screen: IntegrationScreen
  ): Record<string, unknown> | null {
    if (this.selfDestinationSent) return null;
    const dest = this.destination();
    if (!dest?.code) return null;
    const fields = fieldsFromIntegrationScreen(screen);
    if (!fields.length) return null;

    const selected = this.beneficiary();
    const self =
      selected?.id.startsWith(SELF_BENEFICIARY_PREFIX) && selected.accountNumber ? selected : null;
    const values: Record<string, unknown> = {
      ...hiddenDefaultsFromIntegrationScreen(screen)
    };
    if (fields.some((field) => field.code === 'destRail')) {
      values['destRail'] = dest.code;
    }
    if (self) {
      values['destAccount'] = self.accountNumber;
      if (self.phone) {
        values['destPhone'] = self.phone;
        values['phoneNumber'] = self.phone;
      }
    }

    for (const field of fields) {
      if (!field.required) continue;
      const value = values[field.code];
      if (value == null || String(value).trim() === '') return null;
    }
    if (!fields.some((field) => field.code === 'destRail' || field.code === 'destAccount')) {
      return null;
    }
    this.selfDestinationSent = true;
    return values;
  }

  /** Le récapitulatif du code affiche un bénéficiaire : ici son wallet ou son mobile. */
  private rememberBeneficiary(values: Record<string, unknown>): void {
    const beneficiary = values['destPhone'] ?? values['destAccount'];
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

/** Carnet replay ou compte du client : pas un identifiant de bénéficiaire payment-2. */
function isLocalBeneficiary(id: string): boolean {
  return id === 'replay' || id.startsWith(SELF_BENEFICIARY_PREFIX);
}

/** Mobile du compte, au format attendu par le formulaire Coris Money. */
function selfPhone(msisdn: string | undefined): string | undefined {
  if (!msisdn) return undefined;
  const digits = msisdn.replace(/\D/g, '');
  if (/^226\d{8}$/.test(digits)) return digits;
  if (/^\d{8}$/.test(digits)) return `226${digits}`;
  return undefined;
}
