"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillPaymentHomePage = void 0;
const core_1 = require("@angular/core");
const router_1 = require("@angular/router");
const angular_1 = require("@ionic/angular");
const rxjs_1 = require("rxjs");
const payment2_api_client_1 = require("../../../../core/api/payment2-api.client");
const auth_service_1 = require("../../../../core/auth/auth.service");
const idempotency_service_1 = require("../../../../core/idempotency/idempotency.service");
const gateway_screen_driver_service_1 = require("../../../../core/journey/gateway-screen-driver.service");
const journey_session_service_1 = require("../../../../core/journey/journey-session.service");
const error_normalizer_service_1 = require("../../../../core/error/error-normalizer.service");
const i18n_service_1 = require("../../../../core/i18n/i18n.service");
const translate_pipe_1 = require("../../../../core/i18n/translate.pipe");
const billers_1 = require("../../../../core/coris-data/billers");
const gateway_form_mapper_1 = require("../../../../shared/models/gateway-form.mapper");
const presentation_1 = require("../../../../shell/presentation");
const p2_journey_renderer_component_1 = require("../../../../shared/components/p2-journey-renderer.component");
const p2_loader_component_1 = require("../../../../shared/components/p2-loader.component");
const PAGE_SIZE = 30;
const PRODUCT_CODE = 'BILL_PAYMENT';
const ACCESS_CHANNEL = 'MOBILE';
const BILLER_ICONS = {
    SONABEL: 'flash-outline',
    ONEA: 'water-outline',
    'CANAL+': 'tv-outline',
    CANAL: 'tv-outline',
    IMPOTS: 'business-outline',
    ORANGE: 'phone-portrait-outline'
};
const CATEGORY_ICONS = {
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
let BillPaymentHomePage = class BillPaymentHomePage {
    constructor() {
        this.api = (0, core_1.inject)(payment2_api_client_1.Payment2ApiClient);
        this.auth = (0, core_1.inject)(auth_service_1.AuthService);
        this.session = (0, core_1.inject)(journey_session_service_1.JourneySessionService);
        this.idempotency = (0, core_1.inject)(idempotency_service_1.IdempotencyService);
        this.driver = (0, core_1.inject)(gateway_screen_driver_service_1.GatewayScreenDriverService);
        this.errors = (0, core_1.inject)(error_normalizer_service_1.ErrorNormalizerService);
        this.i18n = (0, core_1.inject)(i18n_service_1.I18nService);
        this.toast = (0, core_1.inject)(angular_1.ToastController);
        this.router = (0, core_1.inject)(router_1.Router);
        this.loading = (0, core_1.signal)(true);
        this.busy = (0, core_1.signal)(false);
        this.catalogSections = (0, core_1.signal)([]);
        this.productSections = (0, core_1.signal)([]);
        this.catalogTitle = (0, core_1.signal)('');
        this.catalogHasMore = (0, core_1.signal)(false);
        this.catalogLoading = (0, core_1.signal)(false);
        this.catalogSelectedCategoryId = (0, core_1.signal)(null);
        this.catalogQuery = '';
        this.catalogPage = 0;
        this.searchTimer = null;
        this.loadedProducts = [];
    }
    /** Pilotage des écrans gateway — enrichissement produit propre au facturier. */
    get driveOptions() {
        return {
            announceCreation: true,
            enrich: (screen) => this.enrichScreenFields(screen),
            onOtpPrompt: () => this.renderer?.clearPin(),
            onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
        };
    }
    get stepType() {
        return String(this.session.currentStep()?.type || '').toUpperCase();
    }
    get hideHeader() {
        return this.stepType === 'RESULT';
    }
    get minimalChrome() {
        return this.stepType === 'BILL_FORM' || this.stepType === 'GATEWAY_FORM';
    }
    get immersive() {
        return (this.stepType === 'BILL_FORM' ||
            this.stepType === 'GATEWAY_FORM' ||
            this.stepType === 'PIN' ||
            this.stepType === 'RESULT');
    }
    get title() {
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
    async ngOnInit() {
        try {
            await this.auth.ensurePayment2Session();
            const journey = await (0, rxjs_1.firstValueFrom)(this.api.getJourney(PRODUCT_CODE, 'BILL_PAY'));
            const { attemptId } = this.idempotency.newAttempt();
            this.session.start(journey, attemptId);
            await this.reloadCatalog();
        }
        catch (e) {
            const n = this.errors.normalize(e);
            await this.showToast(n.message);
        }
        finally {
            this.loading.set(false);
        }
    }
    async onFilterCategory(categoryId) {
        this.catalogSelectedCategoryId.set(categoryId);
        this.catalogQuery = '';
        this.renderer?.billSearch.set('');
        this.catalogTitle.set(this.categoryLabel(categoryId));
        await this.reloadCatalog();
    }
    onCatalogSearch(q) {
        if (this.searchTimer)
            clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
            void this.runSearch(q);
        }, 300);
    }
    async runSearch(q) {
        this.catalogQuery = q.trim();
        this.catalogTitle.set(this.catalogQuery || this.categoryLabel(this.catalogSelectedCategoryId()));
        await this.reloadCatalog();
    }
    async onLoadMore() {
        if (!this.catalogHasMore() || this.catalogLoading())
            return;
        this.catalogPage += 1;
        await this.fetchCatalog(true);
    }
    /** Facturier choisi → charge les produits et démarre ou affiche le picker. */
    async onBillerSelect(pick) {
        this.productSections.set([]);
        this.loadedProducts = [];
        this.session.patchAnswers({
            billerCode: pick.code,
            billerName: pick.name
        });
        this.busy.set(true);
        this.catalogLoading.set(true);
        try {
            const products = (await (0, rxjs_1.firstValueFrom)(this.api.listBillerProducts(pick.code))).filter((p) => p.actif !== false);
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
                            sub: (0, gateway_form_mapper_1.productJourneyHint)(p.journeyCode, p.lookupMode),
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
        }
        catch (e) {
            const n = this.errors.normalize(e);
            await this.showToast(n.message || 'Produits indisponibles');
            this.renderer?.clearBiller();
        }
        finally {
            this.busy.set(false);
            this.catalogLoading.set(false);
        }
    }
    async onProductSelect(it) {
        const code = String(it.meta?.['code'] || it.id);
        const product = this.loadedProducts.find((p) => p.code === code);
        const billerCode = String(this.session.answers()['billerCode'] || '');
        const billerName = String(this.session.answers()['billerName'] || billerCode);
        if (!product || !billerCode) {
            await this.showToast('Produit introuvable');
            return;
        }
        await this.startProductJourney({
            code: billerCode,
            name: billerName,
            icon: this.renderer?.selectedBiller()?.icon
        }, product);
    }
    onClearProducts() {
        this.productSections.set([]);
        this.loadedProducts = [];
        this.driver.stopPolling();
        this.session.setGatewayScreen(null);
        this.renderer?.selectedBiller.set(null);
        this.session.goToType('BILL_FORM');
    }
    /**
     * Démarre le paiement gateway avec biller+product — le BPMN / UI schema
     * produit pilote les écrans suivants (LOOKUP → CONFIRM → OTP…).
     */
    async startProductJourney(biller, product) {
        const attemptId = this.session.attemptId();
        if (!attemptId)
            return;
        this.productSections.set([]);
        this.busy.set(true);
        try {
            this.session.patchAnswers({
                billerCode: biller.code,
                billerName: biller.name,
                productCode: product.code,
                productName: product.name,
                productJourneyCode: product.journeyCode,
                lookupMode: product.lookupMode,
                amountPolicy: product.amountPolicy
            });
            const key = this.idempotency.keyFor(attemptId);
            const screen = await (0, rxjs_1.firstValueFrom)(this.api.startBillPayment({
                currency: 'XOF',
                customerReference: `MOB-BILL-${Date.now()}`,
                billerCode: biller.code,
                productCode: product.code,
                idempotencyKey: key,
                channel: ACCESS_CHANNEL,
                accessChannel: ACCESS_CHANNEL
            }));
            await this.driver.drive(screen, this.driveOptions);
        }
        catch (e) {
            const n = this.errors.normalize(e);
            await this.showToast(n.message || 'Impossible de démarrer le parcours produit');
            this.onClearProducts();
        }
        finally {
            this.busy.set(false);
        }
    }
    async onGatewayFormSubmit(values) {
        const po = this.session.paymentOrder();
        if (!po?.paymentOrderId)
            return;
        const merged = this.normalizeBillAnswers({
            ...this.session.answers(),
            ...values
        });
        this.session.patchAnswers(merged);
        this.busy.set(true);
        try {
            await this.driver.submit(po.paymentOrderId, 'SUBMIT_FORM', merged, this.driveOptions);
        }
        catch (e) {
            const n = this.errors.normalize(e);
            await this.showToast(n.message || 'Validation échouée');
        }
        finally {
            this.busy.set(false);
        }
    }
    /** @deprecated Ancien flux mock — conservé si createOrder émis ailleurs. */
    async onCreateOrder() {
        const a = this.session.answers();
        const billerCode = String(a['billerCode'] || '');
        const productCode = String(a['productCode'] || '');
        if (billerCode && productCode) {
            const product = this.loadedProducts.find((p) => p.code === productCode) ||
                { code: productCode, name: String(a['productName'] || productCode) };
            await this.startProductJourney({ code: billerCode, name: String(a['billerName'] || billerCode) }, product);
        }
    }
    async onConfirmOtp(otp) {
        const po = this.session.paymentOrder();
        if (!po?.paymentOrderId)
            return;
        this.busy.set(true);
        try {
            await this.driver.submit(po.paymentOrderId, 'SUBMIT_OTP', { otp }, this.driveOptions);
        }
        catch (e) {
            const n = this.errors.normalize(e);
            await this.showToast(n.message);
            this.renderer?.clearPin();
        }
        finally {
            this.busy.set(false);
        }
    }
    async onDone() {
        this.driver.stopPolling();
        this.session.reset();
        await this.router.navigateByUrl('/tabs/home');
    }
    normalizeBillAnswers(raw) {
        const out = { ...raw };
        const ref = String(out['subscriberReference'] ??
            out['meterNumber'] ??
            out['reference'] ??
            out['billReference'] ??
            '').trim();
        if (ref) {
            out['subscriberReference'] = out['subscriberReference'] ?? ref;
            out['billReference'] = out['billReference'] ?? ref;
            out['reference'] = ref;
            if (out['meterNumber'] == null)
                out['meterNumber'] = ref;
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
    enrichScreenFields(screen) {
        const productCode = String(this.session.answers()['productCode'] || '');
        const product = this.loadedProducts.find((p) => p.code === productCode);
        const amountFields = product?.amountFields;
        if (!amountFields?.length)
            return screen;
        const existing = (0, gateway_form_mapper_1.fieldsFromIntegrationScreen)(screen);
        const codes = new Set(existing.map((f) => f.code));
        const extra = (0, gateway_form_mapper_1.mapGatewayFields)(amountFields).filter((f) => !codes.has(f.code));
        if (!extra.length)
            return screen;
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
    categoryLabel(categoryId) {
        if (!categoryId)
            return '';
        const chips = this.catalogSections().find((s) => s.displayKind === 'FILTER_CHIPS');
        return chips?.items.find((i) => i.id === categoryId)?.label || '';
    }
    async reloadCatalog() {
        this.catalogPage = 0;
        await this.fetchCatalog(false);
    }
    async fetchCatalog(append) {
        this.catalogLoading.set(true);
        try {
            const layout = await (0, rxjs_1.firstValueFrom)(this.api.getProductCatalog(PRODUCT_CODE, {
                channel: ACCESS_CHANNEL,
                category: this.catalogQuery
                    ? undefined
                    : this.catalogSelectedCategoryId() || undefined,
                q: this.catalogQuery || undefined,
                page: this.catalogPage,
                size: PAGE_SIZE
            }));
            if (!layout.sections?.length) {
                await this.applyLegacyFallback(append);
                return;
            }
            this.applyLayout(layout, append);
        }
        catch (e) {
            try {
                await this.applyLegacyFallback(append);
            }
            catch {
                const n = this.errors.normalize(e);
                await this.showToast(n.message || 'Catalogue indisponible');
            }
        }
        finally {
            this.catalogLoading.set(false);
        }
    }
    applyLayout(layout, append) {
        const sections = (0, presentation_1.mapGatewayCatalogSections)(layout.sections, {
            selectedFilterId: this.catalogSelectedCategoryId()
        });
        if (!append || !sections.length) {
            this.catalogSections.set(sections);
        }
        else {
            this.catalogSections.set(this.mergeLeafAppend(this.catalogSections(), sections));
        }
        const leaf = this.catalogSections().find((s) => s.displayKind === 'LEAF_LIST');
        this.catalogHasMore.set(!!leaf?.hasMore);
    }
    mergeLeafAppend(prev, next) {
        return next.map((sec) => {
            if (sec.displayKind !== 'LEAF_LIST' && sec.displayKind !== 'ENTRY_GRID') {
                return prev.find((p) => p.id === sec.id) ?? sec;
            }
            const prevLeaf = prev.find((p) => p.id === sec.id);
            if (!prevLeaf)
                return sec;
            const seen = new Set(prevLeaf.items.map((i) => i.id));
            return {
                ...sec,
                items: [...prevLeaf.items, ...sec.items.filter((i) => !seen.has(i.id))]
            };
        });
    }
    async applyLegacyFallback(append) {
        const [categories, page] = await Promise.all([
            (0, rxjs_1.firstValueFrom)(this.api.listBillerCategories()),
            (0, rxjs_1.firstValueFrom)(this.api.listBillers({
                category: this.catalogQuery
                    ? undefined
                    : this.catalogSelectedCategoryId() || undefined,
                q: this.catalogQuery || undefined,
                page: this.catalogPage,
                size: PAGE_SIZE
            }))
        ]);
        const leafItems = page.items.map((b) => ({
            id: b.code,
            label: b.name,
            sub: b.description || b.categoryLabel || b.providerCode || 'Facture',
            icon: BILLER_ICONS[b.code] || CATEGORY_ICONS[b.categoryCode || ''] || 'receipt-outline',
            meta: { code: b.code }
        }));
        const sections = [
            {
                id: 'favorites',
                displayKind: 'SHORTCUT_SLIDE',
                title: 'Vos favoris',
                items: billers_1.BILL_FAVORITES.map((f) => ({
                    id: f.code,
                    label: f.name,
                    sub: f.sub,
                    icon: f.icon,
                    meta: { code: f.code }
                }))
            },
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
        }
        else {
            this.catalogSections.set(this.mergeLeafAppend(this.catalogSections(), sections));
        }
        this.catalogHasMore.set(page.hasMore);
    }
    async showToast(message) {
        const t = await this.toast.create({
            message: this.i18n.t(message),
            duration: 3200,
            color: 'danger'
        });
        await t.present();
    }
};
exports.BillPaymentHomePage = BillPaymentHomePage;
__decorate([
    (0, core_1.ViewChild)('renderer')
], BillPaymentHomePage.prototype, "renderer", void 0);
exports.BillPaymentHomePage = BillPaymentHomePage = __decorate([
    (0, core_1.Component)({
        standalone: true,
        imports: [angular_1.IonicModule, p2_journey_renderer_component_1.P2JourneyRendererComponent, p2_loader_component_1.P2LoaderComponent, translate_pipe_1.TranslatePipe],
        templateUrl: './bill-payment-home.page.html',
        styleUrls: ['./bill-payment-home.page.scss']
    })
], BillPaymentHomePage);
