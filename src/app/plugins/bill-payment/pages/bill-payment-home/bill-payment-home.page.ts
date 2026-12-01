import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
import { AuthService } from '../../../../core/auth/auth.service';
import { IdempotencyService } from '../../../../core/idempotency/idempotency.service';
import {
  GatewayScreenDriverService,
  type GatewayDriveOptions
} from '../../../../core/journey/gateway-screen-driver.service';
import { JourneySessionService } from '../../../../core/journey/journey-session.service';
import { ReplayDraftService } from '../../../../core/journey/replay-draft.service';
import { ErrorNormalizerService } from '../../../../core/error/error-normalizer.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { FirstOpTutorialService } from '../../../../shell/first-op-tutorial/first-op-tutorial.service';
import {
  type GatewayBillerProduct,
  type GatewayCatalogLayout,
  type IntegrationScreen
} from '../../../../shared/models/gateway.models';
import type { ProductJourney } from '../../../../shared/models/payment.models';
import { productJourneyHint, mapGatewayFields, fieldsFromIntegrationScreen } from '../../../../shared/models/gateway-form.mapper';
import {
  mapGatewayCatalogSections,
  CmJourneyBackButtonComponent,
  type CatalogItem,
  type CatalogSection
} from '../../../../shell/presentation';
import {
  BillBillerPick,
  P2JourneyRendererComponent
} from '../../../../shared/components/p2-journey-renderer.component';
import { P2LoaderComponent } from '../../../../shared/components/p2-loader.component';

const PAGE_SIZE = 30;
const PRODUCT_CODE = 'BILL_PAYMENT';
const ACCESS_CHANNEL = 'MOBILE';

/** Shell UI local (catalogue → gateway → PIN → résultat) — pas de données facturier mock. */
const BILL_PAY_JOURNEY: ProductJourney = {
  productCode: PRODUCT_CODE,
  name: 'Paiement de factures',
  journeyCode: 'BILL_PAY',
  version: 1,
  steps: [
    { code: 'BILL', type: 'BILL_FORM', title: 'Facturier' },
    { code: 'GATEWAY', type: 'GATEWAY_FORM', title: 'Saisie' },
    { code: 'AUTHENTICATION', type: 'PIN', title: 'Saisissez votre code PIN' },
    { code: 'RESULT', type: 'RESULT', title: 'Résultat' }
  ]
};

/** Icônes de catégorie catalogue (codes payment-2), pas de facturiers en dur. */
const CATEGORY_ICONS: Record<string, string> = {
  ENERGY_WATER: 'flash-outline',
  TELECOM_MEDIA: 'tv-outline',
  EDUCATION: 'school-outline',
  GOVERNMENT: 'business-outline',
  INSURANCE_HEALTH: 'medkit-outline',
  OTHER: 'receipt-outline'
};

/**
 * Facturier → produits → parcours gateway (IntegrationScreen).
 *
 * 1. Catalogue (displayKind)
 * 2. Choix produit si plusieurs (journeyCode PREPAID / OPEN_BILLS…)
 * 3. POST /bill-payment → écrans FORM/OTP/SUCCESS du BPMN produit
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
  templateUrl: './bill-payment-home.page.html',
  styleUrls: ['./bill-payment-home.page.scss']
})
export class BillPaymentHomePage implements OnInit {
  @ViewChild('renderer') renderer?: P2JourneyRendererComponent;

  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  readonly session = inject(JourneySessionService);
  private readonly idempotency = inject(IdempotencyService);
  private readonly driver = inject(GatewayScreenDriverService);
  private readonly errors = inject(ErrorNormalizerService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly router = inject(Router);
  private readonly replayDrafts = inject(ReplayDraftService);
  private readonly firstOp = inject(FirstOpTutorialService);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly catalogSections = signal<CatalogSection[]>([]);
  readonly productSections = signal<CatalogSection[]>([]);
  readonly catalogTitle = signal('');
  readonly catalogHasMore = signal(false);
  readonly catalogLoading = signal(false);
  readonly catalogSelectedCategoryId = signal<string | null>(null);

  private catalogQuery = '';
  private catalogPage = 0;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private loadedProducts: GatewayBillerProduct[] = [];

  /** Pilotage des écrans gateway — enrichissement produit propre au facturier. */
  private get driveOptions(): GatewayDriveOptions {
    return {
      announceCreation: true,
      enrich: (screen) => this.enrichScreenFields(screen),
      onOtpPrompt: () => this.renderer?.clearPin(),
      onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
    };
  }

  private get stepType(): string {
    return String(this.session.currentStep()?.type || '').toUpperCase();
  }

  get hideHeader(): boolean {
    return this.stepType === 'RESULT';
  }

  get minimalChrome(): boolean {
    return this.stepType === 'BILL_FORM' || this.stepType === 'GATEWAY_FORM';
  }

  get immersive(): boolean {
    return (
      this.stepType === 'BILL_FORM' ||
      this.stepType === 'GATEWAY_FORM' ||
      this.stepType === 'PIN' ||
      this.stepType === 'RESULT'
    );
  }

  /** Gateway / PIN — le retour abandonne vers le catalogue facturiers. */
  get inGatewayJourney(): boolean {
    return this.stepType === 'GATEWAY_FORM' || this.stepType === 'PIN';
  }

  get title(): string {
    if (this.stepType === 'GATEWAY_FORM') {
      return this.session.gatewayScreen()?.title || 'Saisie';
    }
    if (this.stepType === 'BILL_FORM') {
      return this.productSections().length ? 'Produits' : 'Facturier';
    }
    return this.session.currentStep()?.title
      || this.session.journey()?.name
      || 'Paiement de factures';
  }

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensurePayment2Session();
      const { attemptId } = this.idempotency.newAttempt();
      this.session.start(BILL_PAY_JOURNEY, attemptId);
      await this.reloadCatalog();
      await this.applyReplayDraft();
    } catch (e) {
      const n = this.errors.normalize(e);
      await this.showToast(n.message);
    } finally {
      this.loading.set(false);
      if (!this.inGatewayJourney) {
        queueMicrotask(() => this.firstOp.maybeStart('bills'));
      }
    }
  }

  ionViewDidEnter(): void {
    if (!this.loading() && !this.inGatewayJourney) {
      this.firstOp.maybeStart('bills');
      void this.applyReplayDraft();
    }
  }

  async onFilterCategory(categoryId: string | null): Promise<void> {
    this.catalogSelectedCategoryId.set(categoryId);
    this.catalogQuery = '';
    this.renderer?.billSearch.set('');
    this.catalogTitle.set(this.categoryLabel(categoryId));
    await this.reloadCatalog();
  }

  onCatalogSearch(q: string): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      void this.runSearch(q);
    }, 300);
  }

  private async runSearch(q: string): Promise<void> {
    this.catalogQuery = q.trim();
    this.catalogTitle.set(this.catalogQuery || this.categoryLabel(this.catalogSelectedCategoryId()));
    await this.reloadCatalog();
  }

  async onLoadMore(): Promise<void> {
    if (!this.catalogHasMore() || this.catalogLoading()) return;
    this.catalogPage += 1;
    await this.fetchCatalog(true);
  }

  /** Facturier choisi → charge les produits et démarre ou affiche le picker. */
  async onBillerSelect(pick: BillBillerPick): Promise<void> {
    this.productSections.set([]);
    this.loadedProducts = [];
    this.session.patchAnswers({
      billerCode: pick.code,
      billerName: pick.name
    });
    this.busy.set(true);
    this.catalogLoading.set(true);
    try {
      const products = (await firstValueFrom(this.api.listBillerProducts(pick.code))).filter(
        (p) => p.actif !== false
      );
      this.loadedProducts = products;
      if (!products.length) {
        await this.showToast(this.i18n.t('bill.noProduct', { biller: pick.code }));
        this.renderer?.clearBiller();
        return;
      }
      if (products.length === 1) {
        await this.startProductJourney(pick, products[0]);
        return;
      }
      this.productSections.set([
        {
          id: 'products',
          displayKind: 'LEAF_LIST',
          searchable: false,
          items: products.map((p) => {
            const journey = String(p.journeyCode || '').toUpperCase();
            return {
              id: p.code,
              label: p.name,
              sub: productJourneyHint(p.journeyCode, p.lookupMode),
              icon: journey === 'PREPAID' ? 'flash-outline' : 'document-text-outline',
              meta: {
                code: p.code,
                journeyCode: p.journeyCode,
                lookupMode: p.lookupMode,
                amountPolicy: p.amountPolicy
              }
            };
          })
        }
      ]);
    } catch (e) {
      const n = this.errors.normalize(e);
      await this.showToast(n.message || 'Produits indisponibles');
      this.renderer?.clearBiller();
    } finally {
      this.busy.set(false);
      this.catalogLoading.set(false);
    }
  }

  async onProductSelect(it: CatalogItem): Promise<void> {
    const code = String(it.meta?.['code'] || it.id);
    const product = this.loadedProducts.find((p) => p.code === code);
    const billerCode = String(this.session.answers()['billerCode'] || '');
    const billerName = String(this.session.answers()['billerName'] || billerCode);
    if (!product || !billerCode) {
      await this.showToast('Produit introuvable');
      return;
    }
    await this.startProductJourney(
      {
        code: billerCode,
        name: billerName,
        icon: this.renderer?.selectedBiller()?.icon
      },
      product
    );
  }

  onClearProducts(): void {
    this.productSections.set([]);
    this.loadedProducts = [];
    this.driver.stopPolling();
    this.driver.clearHistory();
    this.session.setGatewayScreen(null);
    this.renderer?.selectedBiller.set(null);
    this.session.goToType('BILL_FORM');
  }

  onJourneyRestored(step: 'GATEWAY_FORM' | 'PIN'): void {
    if (step === 'PIN') {
      this.renderer?.clearPin();
    }
  }

  /**
   * Rejeu historique : facturier + produit + champs (référence, montant…) puis
   * démarrage pour préremplir toutes les étapes gateway.
   */
  private async applyReplayDraft(): Promise<void> {
    const draft = this.replayDrafts.consume(PRODUCT_CODE, 'PAIEMENT_FACTURE');
    if (!draft) return;

    const a = draft.answers;
    const text = (k: string): string | undefined => {
      const v = a[k];
      return typeof v === 'string' && v.trim() ? v.trim() : undefined;
    };
    const billerCode = text('billerCode');
    if (!billerCode) {
      this.session.patchAnswers({ ...a });
      return;
    }

    const billerName = text('billerName') || billerCode;
    const productCode = text('productCode');
    this.session.patchAnswers({ ...a });

    if (!productCode) {
      await this.onBillerSelect({ code: billerCode, name: billerName });
      return;
    }

    try {
      const products = (await firstValueFrom(this.api.listBillerProducts(billerCode))).filter(
        (p) => p.actif !== false
      );
      this.loadedProducts = products;
      const product =
        products.find((p) => p.code === productCode) ||
        ({
          code: productCode,
          name: text('productName') || productCode,
          journeyCode: text('productJourneyCode'),
          lookupMode: text('lookupMode'),
          amountPolicy: text('amountPolicy')
        } as GatewayBillerProduct);
      await this.startProductJourney({ code: billerCode, name: billerName }, product);
    } catch (e) {
      const n = this.errors.normalize(e);
      await this.showToast(n.message || 'Impossible de rejouer cette facture');
    }
  }

  /**
   * Démarre le paiement gateway avec biller+product — le BPMN / UI schema
   * produit pilote les écrans suivants (LOOKUP → CONFIRM → OTP…).
   */
  private async startProductJourney(
    biller: BillBillerPick,
    product: GatewayBillerProduct
  ): Promise<void> {
    const attemptId = this.session.attemptId();
    if (!attemptId) return;

    this.productSections.set([]);
    this.busy.set(true);
    try {
      const prior = this.session.answers();
      this.session.patchAnswers({
        ...prior,
        billerCode: biller.code,
        billerName: biller.name,
        productCode: product.code,
        productName: product.name,
        productJourneyCode: product.journeyCode,
        lookupMode: product.lookupMode,
        amountPolicy: product.amountPolicy
      });

      const amountRaw = prior['amount'];
      const amount =
        typeof amountRaw === 'number'
          ? amountRaw
          : typeof amountRaw === 'string' && amountRaw.trim()
            ? Number(amountRaw)
            : undefined;
      const billReference =
        (typeof prior['billReference'] === 'string' && prior['billReference']) ||
        (typeof prior['meterNumber'] === 'string' && prior['meterNumber']) ||
        undefined;

      const key = this.idempotency.keyFor(attemptId);
      const screen = await firstValueFrom(
        this.api.startBillPayment({
          currency: 'XOF',
          customerReference: `MOB-BILL-${Date.now()}`,
          billerCode: biller.code,
          productCode: product.code,
          idempotencyKey: key,
          channel: ACCESS_CHANNEL,
          accessChannel: ACCESS_CHANNEL,
          ...(Number.isFinite(amount) && (amount as number) > 0 ? { amount: amount as number } : {}),
          ...(billReference ? { billReference } : {}),
          ...(typeof prior['phoneNumber'] === 'string' ? { phoneNumber: prior['phoneNumber'] } : {})
        })
      );
      this.driver.clearHistory();
      await this.driver.drive(screen, this.driveOptions);
    } catch (e) {
      const n = this.errors.normalize(e);
      await this.showToast(n.message || 'Impossible de démarrer le parcours produit');
      this.onClearProducts();
    } finally {
      this.busy.set(false);
    }
  }

  async onGatewayFormSubmit(values: Record<string, unknown>): Promise<void> {
    const po = this.session.paymentOrder();
    if (!po?.paymentOrderId) return;

    const merged = this.normalizeBillAnswers({
      ...this.session.answers(),
      ...values
    });
    this.session.patchAnswers(merged);

    this.busy.set(true);
    try {
      await this.driver.submit(po.paymentOrderId, 'SUBMIT_FORM', merged, this.driveOptions);
    } catch (e) {
      const n = this.errors.normalize(e);
      await this.showToast(n.message || 'Validation échouée');
    } finally {
      this.busy.set(false);
    }
  }

  /** @deprecated Ancien flux mock — conservé si createOrder émis ailleurs. */
  async onCreateOrder(): Promise<void> {
    const a = this.session.answers();
    const billerCode = String(a['billerCode'] || '');
    const productCode = String(a['productCode'] || '');
    if (billerCode && productCode) {
      const product =
        this.loadedProducts.find((p) => p.code === productCode) ||
        ({ code: productCode, name: String(a['productName'] || productCode) } as GatewayBillerProduct);
      await this.startProductJourney(
        { code: billerCode, name: String(a['billerName'] || billerCode) },
        product
      );
    }
  }

  async onConfirmOtp(otp: string): Promise<void> {
    const po = this.session.paymentOrder();
    if (!po?.paymentOrderId) return;
    this.busy.set(true);
    try {
      await this.driver.submit(po.paymentOrderId, 'SUBMIT_OTP', { otp }, this.driveOptions);
    } catch (e) {
      const n = this.errors.normalize(e);
      await this.showToast(n.message);
      this.renderer?.clearPin();
    } finally {
      this.busy.set(false);
    }
  }

  async onDone(): Promise<void> {
    this.driver.stopPolling();
    this.session.reset();
    await this.router.navigateByUrl('/tabs/home');
  }

  private normalizeBillAnswers(raw: Record<string, unknown>): Record<string, unknown> {
    const out = { ...raw };
    const ref = String(
      out['subscriberReference'] ??
        out['meterNumber'] ??
        out['reference'] ??
        out['billReference'] ??
        ''
    ).trim();
    if (ref) {
      out['subscriberReference'] = out['subscriberReference'] ?? ref;
      out['billReference'] = out['billReference'] ?? ref;
      out['reference'] = ref;
      if (out['meterNumber'] == null) out['meterNumber'] = ref;
    }
    if (out['amount'] != null) {
      out['amount'] = Number(out['amount']);
    }
    if (out['confirmPay'] != null) {
      out['confirmPay'] = !!out['confirmPay'];
    }
    return out;
  }

  /** Ajoute amountFields produit (PREPAID) si absents du FORM gateway. */
  private enrichScreenFields(screen: IntegrationScreen): IntegrationScreen {
    const productCode = String(this.session.answers()['productCode'] || '');
    const product = this.loadedProducts.find((p) => p.code === productCode);
    const amountFields = product?.amountFields;
    if (!amountFields?.length) return screen;

    const existing = fieldsFromIntegrationScreen(screen);
    const codes = new Set(existing.map((f) => f.code));
    const extra = mapGatewayFields(amountFields).filter((f) => !codes.has(f.code));
    if (!extra.length) return screen;

    return {
      ...screen,
      fields: [
        ...(screen.fields || existing.map((f) => ({
          name: f.code,
          label: f.label,
          type: f.type,
          required: f.required,
          placeholder: f.placeholder,
          options: f.options
        }))),
        ...extra.map((f) => ({
          name: f.code,
          label: f.label,
          type: f.type,
          required: f.required ?? true,
          placeholder: f.placeholder,
          min: f.min,
          max: f.max,
          options: f.options
        }))
      ]
    };
  }

  private categoryLabel(categoryId: string | null): string {
    if (!categoryId) return '';
    const chips = this.catalogSections().find((s) => s.displayKind === 'FILTER_CHIPS');
    return chips?.items.find((i) => i.id === categoryId)?.label || '';
  }

  private async reloadCatalog(): Promise<void> {
    this.catalogPage = 0;
    await this.fetchCatalog(false);
  }

  private async fetchCatalog(append: boolean): Promise<void> {
    this.catalogLoading.set(true);
    try {
      const layout = await firstValueFrom(
        this.api.getProductCatalog(PRODUCT_CODE, {
          channel: ACCESS_CHANNEL,
          category: this.catalogQuery
            ? undefined
            : this.catalogSelectedCategoryId() || undefined,
          q: this.catalogQuery || undefined,
          page: this.catalogPage,
          size: PAGE_SIZE
        })
      );
      if (!layout.sections?.length) {
        await this.applyLegacyFallback(append);
        return;
      }
      if (!this.applyLayout(layout, append)) {
        await this.applyLegacyFallback(append);
      }
    } catch (e) {
      try {
        await this.applyLegacyFallback(append);
      } catch {
        const n = this.errors.normalize(e);
        await this.showToast(n.message || 'Catalogue indisponible');
      }
    } finally {
      this.catalogLoading.set(false);
    }
  }

  /** @returns false si aucune section de navigation facturiers (legacy fallback). */
  private applyLayout(layout: GatewayCatalogLayout, append: boolean): boolean {
    // payMethods (bindsTo payProvider) sert l'étape gateway, pas la liste facturiers.
    const browseSections = (layout.sections || []).filter(
      (s) => s.bindsTo !== 'payProvider' && s.id !== 'payMethods'
    );
    if (!browseSections.length) {
      return false;
    }
    const sections = mapGatewayCatalogSections(browseSections, {
      selectedFilterId: this.catalogSelectedCategoryId()
    });

    if (!append || !sections.length) {
      this.catalogSections.set(sections);
    } else {
      this.catalogSections.set(this.mergeLeafAppend(this.catalogSections(), sections));
    }

    const leaf = this.catalogSections().find((s) => s.displayKind === 'LEAF_LIST');
    this.catalogHasMore.set(!!leaf?.hasMore);
    return true;
  }

  private mergeLeafAppend(prev: CatalogSection[], next: CatalogSection[]): CatalogSection[] {
    return next.map((sec) => {
      if (sec.displayKind !== 'LEAF_LIST' && sec.displayKind !== 'ENTRY_GRID') {
        return prev.find((p) => p.id === sec.id) ?? sec;
      }
      const prevLeaf = prev.find((p) => p.id === sec.id);
      if (!prevLeaf) return sec;
      const seen = new Set(prevLeaf.items.map((i) => i.id));
      return {
        ...sec,
        items: [...prevLeaf.items, ...sec.items.filter((i) => !seen.has(i.id))]
      };
    });
  }

  private async applyLegacyFallback(append: boolean): Promise<void> {
    const [categories, page] = await Promise.all([
      firstValueFrom(this.api.listBillerCategories()),
      firstValueFrom(
        this.api.listBillers({
          category: this.catalogQuery
            ? undefined
            : this.catalogSelectedCategoryId() || undefined,
          q: this.catalogQuery || undefined,
          page: this.catalogPage,
          size: PAGE_SIZE
        })
      )
    ]);

    const leafItems = page.items.map((b) => ({
      id: b.code,
      label: b.name,
      sub: b.description || b.categoryLabel || b.providerCode || 'Facture',
      icon: CATEGORY_ICONS[b.categoryCode || ''] || 'receipt-outline',
      meta: { code: b.code }
    }));

    const sections: CatalogSection[] = [
      {
        id: 'categories',
        displayKind: 'FILTER_CHIPS',
        title: 'Catégories',
        selectedId: this.catalogSelectedCategoryId(),
        items: categories.map((c) => ({
          id: c.code,
          label: c.label,
          sub: String(c.billerCount),
          icon: CATEGORY_ICONS[c.code] || 'receipt-outline',
          meta: { code: c.code, billerCount: c.billerCount }
        }))
      },
      {
        id: 'billers',
        displayKind: 'LEAF_LIST',
        searchable: true,
        pageable: true,
        hasMore: page.hasMore,
        items: leafItems
      }
    ];

    if (!append) {
      this.catalogSections.set(sections);
    } else {
      this.catalogSections.set(this.mergeLeafAppend(this.catalogSections(), sections));
    }
    this.catalogHasMore.set(page.hasMore);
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
