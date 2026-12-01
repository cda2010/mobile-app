"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.P2JourneyRendererComponent = void 0;
const core_1 = require("@angular/core");
const forms_1 = require("@angular/forms");
const angular_1 = require("@ionic/angular");
const payment_models_1 = require("../models/payment.models");
const journey_session_service_1 = require("../../core/journey/journey-session.service");
const transactions_1 = require("../../core/coris-data/transactions");
const client_accounts_service_1 = require("../../core/accounts/client-accounts.service");
const billers_1 = require("../../core/coris-data/billers");
const format_1 = require("../../core/coris-data/format");
const i18n_service_1 = require("../../core/i18n/i18n.service");
const translate_pipe_1 = require("../../core/i18n/translate.pipe");
const gateway_form_mapper_1 = require("../models/gateway-form.mapper");
const p2_dynamic_form_component_1 = require("./p2-dynamic-form.component");
const presentation_1 = require("../../shell/presentation");
const CATEGORY_ICONS = {
    ENERGY_WATER: 'flash-outline',
    TELECOM_MEDIA: 'tv-outline',
    EDUCATION: 'school-outline',
    GOVERNMENT: 'business-outline',
    INSURANCE_HEALTH: 'medkit-outline',
    OTHER: 'receipt-outline'
};
/**
 * Familles de produit — déterminent les libellés du récapitulatif
 * (« Fournisseur » vs « Bénéficiaire », « Facture payée » vs « Transfert envoyé »).
 * Les codes transfert étant nombreux et variables (`ACCOUNT_TRANSFER`, `RTGS`,
 * `SWIFT`…), on énumère plutôt l'inverse.
 */
const BILL_LIKE_PRODUCTS = new Set(['BILL_PAYMENT', 'PAIEMENT_FACTURE']);
const NON_TRANSFER_PRODUCTS = new Set([
    'CASH_IN',
    'CASH_OUT',
    'CHECKOUT',
    'LINK',
    'REMITTANCE_RECEIVE'
]);
/**
 * Moteur de rendu Product → Journey → Steps (CDC).
 * UI alignée sur les écrans mock CORIS MONEY (send / bills / PIN / success).
 */
let P2JourneyRendererComponent = class P2JourneyRendererComponent {
    constructor() {
        this.session = (0, core_1.inject)(journey_session_service_1.JourneySessionService);
        this.i18n = (0, core_1.inject)(i18n_service_1.I18nService);
        this.clientAccounts = (0, core_1.inject)(client_accounts_service_1.ClientAccountsService);
        /** Laissé vide, les comptes débitables du client font la liste. */
        this.accounts = [];
        this.beneficiaries = transactions_1.CONTACTS.map((c) => ({
            name: c.name,
            phone: c.phone,
            initial: c.ini
        }));
        this.billers = [
            { code: 'SONABEL', name: 'SONABEL', color: '#e11d48', initial: 'S' },
            { code: 'ONEA', name: 'ONEA', color: '#0ba5ec', initial: 'O' },
            { code: 'ORANGE', name: 'Orange Money', color: '#ff6a00', initial: 'O' },
            { code: 'CANAL', name: 'Canal+', color: '#0b2a6b', initial: 'C' }
        ];
        this.busy = false;
        this.billerGroups = billers_1.BILLERS;
        /** @deprecated Prefer catalogSections (layout gateway). */
        this.catalogCategories = [];
        /** @deprecated Prefer catalogSections. */
        this.catalogBillers = [];
        this.catalogTitle = '';
        this.catalogHasMore = false;
        this.catalogLoading = false;
        /** Chip sélectionné (`null` = Tous). */
        this.catalogSelectedCategoryId = null;
        /**
         * Layout produit payment-2 mappé (`CatalogSection`).
         * Vide → fallback local (favoris + categories/billers inputs).
         */
        this.catalogSections = [];
        /** Produits du facturier sélectionné (picker). */
        this.productSections = [];
        /** Écran Product Gateway (parcours produit). */
        this.gatewayScreen = null;
        /**
         * Comptes proposables au débit sur l'étape émetteur. La page les restreint au
         * rail du paiement en cours : payment-2 sert un formulaire par rail, donc en
         * changer voudrait dire recréer le paiement.
         */
        this.sourceAccounts = [];
        /** Rail du paiement en cours — sert à signaler les comptes d'un autre réseau. */
        this.sourceRail = '';
        this.createOrder = new core_1.EventEmitter();
        this.confirmOtp = new core_1.EventEmitter();
        this.done = new core_1.EventEmitter();
        this.catalogSearch = new core_1.EventEmitter();
        this.catalogFilterCategory = new core_1.EventEmitter();
        this.catalogLoadMore = new core_1.EventEmitter();
        this.billerSelect = new core_1.EventEmitter();
        this.productSelect = new core_1.EventEmitter();
        this.clearProducts = new core_1.EventEmitter();
        this.gatewayFormSubmit = new core_1.EventEmitter();
        /** Identifiant du compte à débiter choisi par le client. */
        this.sourceAccountChange = new core_1.EventEmitter();
        this.pin = (0, core_1.signal)('');
        this.beneficiaryIndex = (0, core_1.signal)(0);
        this.billerIndex = (0, core_1.signal)(0);
        this.channelIndex = (0, core_1.signal)(0);
        this.selectedBiller = (0, core_1.signal)(null);
        this.billSearch = (0, core_1.signal)('');
        this.billAlertClosed = (0, core_1.signal)(false);
        this.autoPay = (0, core_1.signal)(false);
        this.payFromIndex = (0, core_1.signal)(0);
        this.sourcePickerOpen = (0, core_1.signal)(false);
        this.currentBeneficiary = (0, core_1.computed)(() => this.beneficiaries[this.beneficiaryIndex()]);
        this.currentBiller = (0, core_1.computed)(() => this.billers[this.billerIndex()]);
        /** Same keys as app Numpad */
        this.amountKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'];
        this.pinKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
        this.channelChips = ['Wallet à wallet', 'Vers un compte bancaire', 'Autre réseau', 'International'];
        this.sourceAccount = this.clientAccounts.primary;
        this.payFromAccounts = this.clientAccounts.debitable;
        this.billsDue = billers_1.BILLS_DUE;
        this.billFavorites = billers_1.BILL_FAVORITES;
        this.billHistory = billers_1.BILL_HISTORY;
        this.billDueRows = [
            { k: 'Période', v: 'Août 2026' },
            { k: 'Échéance', v: '12 septembre 2026' },
            { k: 'Consommation', v: '128 kWh' },
            { k: 'Frais de service', v: 'Aucun' }
        ];
        this.limitUsed = 215000;
        this.limitMax = 500000;
        this.feeRate = 0.01;
        this.feeNote = 'Frais 1 % · minimum 100 F';
        this.delay = 'reçu sous 5 secondes';
        /** Amount as string draft (TransferScreen), Number on submit */
        this.amountDraft = '';
        this.motifDraft = '';
        this.referenceDraft = '04 21 8834 7';
    }
    /** Sections à rendre — gateway mappé, sinon fallback local. */
    get resolvedCatalogSections() {
        if (this.catalogSections.length) {
            return this.catalogSections.map((s) => {
                const displayKind = (0, presentation_1.normalizeDisplayKind)(s.displayKind);
                return {
                    ...s,
                    displayKind,
                    selectedId: displayKind === 'FILTER_CHIPS'
                        ? this.catalogSelectedCategoryId
                        : s.selectedId ?? null
                };
            });
        }
        return this.localFallbackSections();
    }
    localFallbackSections() {
        return [
            {
                id: 'favorites',
                displayKind: 'SHORTCUT_SLIDE',
                title: 'Vos favoris',
                items: this.billFavorites.map((f) => ({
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
                selectedId: this.catalogSelectedCategoryId,
                items: this.catalogCategories.map((c) => ({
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
                hasMore: this.catalogHasMore,
                loading: this.catalogLoading,
                items: this.catalogBillers.map((b) => ({
                    id: b.code,
                    label: b.name,
                    sub: b.sub,
                    icon: b.icon,
                    meta: { code: b.code, reference: b.reference, amount: b.amount }
                }))
            }
        ];
    }
    categoryIcon(code) {
        return CATEGORY_ICONS[code] || 'receipt-outline';
    }
    onCatalogSearch(value) {
        this.billSearch.set(value ?? '');
        this.catalogSearch.emit(this.billSearch());
    }
    onFilterChip(id) {
        this.catalogFilterCategory.emit(id);
    }
    onCatalogItemSelect(it) {
        const code = String(it.meta?.['code'] || it.id);
        const pick = {
            code,
            name: it.label,
            sub: it.sub,
            icon: it.icon || 'receipt-outline'
        };
        this.selectedBiller.set({
            code: pick.code,
            name: pick.name,
            sub: pick.sub || '',
            icon: pick.icon || 'receipt-outline',
            reference: '',
            amount: 0
        });
        this.billerSelect.emit(pick);
    }
    onProductItemSelect(it) {
        this.productSelect.emit(it);
    }
    onClearProducts() {
        this.clearProducts.emit();
    }
    billerCardTitle() {
        const fromSel = this.selectedBiller()?.name;
        if (fromSel)
            return fromSel;
        const fromAnswers = this.session.answers()['billerName'];
        return typeof fromAnswers === 'string' && fromAnswers ? fromAnswers : 'Facturier';
    }
    get pinLength() {
        const n = Number(this.gatewayScreen?.otpLength);
        if (Number.isFinite(n) && n >= 4 && n <= 8)
            return Math.floor(n);
        return this.isOtpChallenge ? 6 : 4;
    }
    get pinSlots() {
        return Array.from({ length: this.pinLength }, (_, i) => i);
    }
    get isOtpChallenge() {
        const t = String(this.gatewayScreen?.type || '').toUpperCase();
        return t === 'ENTER_OTP' || (this.gatewayScreen?.otpLength != null && this.gatewayScreen.otpLength > 0);
    }
    emitBillerFromDue(d) {
        this.onCatalogItemSelect({
            id: d.billerCode,
            label: d.name,
            icon: d.icon,
            meta: { code: d.billerCode, amount: d.amountValue }
        });
    }
    get gatewayFormFields() {
        return (0, gateway_form_mapper_1.fieldsFromIntegrationScreen)(this.gatewayScreen);
    }
    /**
     * Étape du compte émetteur, reconnue aux champs que payment-2 y demande :
     * le code de l'étape n'arrive pas dans l'écran, seuls ses champs le trahissent.
     */
    get isSourceStep() {
        return this.gatewayFormFields.some((f) => f.code === 'sourceAccount' || f.code === 'msisdn');
    }
    get canChangeSourceAccount() {
        return this.isSourceStep && this.sourceAccounts.length > 1;
    }
    /**
     * Compte réellement débité — même arbitrage que le préremplissage : le compte
     * actif s'il est éligible au rail du paiement, sinon le premier éligible.
     */
    get debitAccount() {
        const active = this.clientAccounts.active();
        if (active && this.sourceAccounts.some((a) => a.id === active.id)) {
            return active;
        }
        return this.sourceAccounts[0] ?? active;
    }
    /** Vrai si débiter ce compte suppose de recréer le paiement (autre rail). */
    needsRestart(account) {
        const rail = this.sourceRail.trim().toUpperCase();
        return !!rail && account.rail.trim().toUpperCase() !== rail;
    }
    toggleSourcePicker() {
        this.sourcePickerOpen.update((open) => !open);
    }
    chooseSourceAccount(accountId) {
        this.sourcePickerOpen.set(false);
        this.sourceAccountChange.emit(accountId);
    }
    /**
     * Réinjecte les valeurs de l'app dans le formulaire affiché. Nécessaire après
     * un changement de compte : le formulaire ne relit ses valeurs initiales que
     * s'il est encore vierge, et le client a pu saisir avant de changer d'avis.
     */
    applyGatewayDefaults(values) {
        this.gatewayForm?.applyValues(values);
    }
    /** Récapitulatif calculé par le backend (montant, frais, source, destination). */
    get gatewayDisplayHtml() {
        return (0, gateway_form_mapper_1.displayHtmlFromIntegrationScreen)(this.gatewayScreen);
    }
    get gatewayHeaderTitle() {
        // Le gateway renvoie souvent le code produit comme titre (`ACCOUNT_TRANSFER`) :
        // on préfère alors le nom lisible du produit.
        const t = String(this.gatewayScreen?.title || '').trim();
        if (t && !/^[A-Z0-9_]+$/.test(t))
            return t;
        const product = String(this.session.answers()['productName'] || '').trim();
        if (product)
            return product;
        return t || 'Saisie';
    }
    get gatewayHeaderSub() {
        const journey = String(this.session.answers()['productJourneyCode'] || '').toUpperCase();
        const fields = this.gatewayFormFields;
        const billSelect = fields.find((f) => f.code === 'billReference' && (f.options?.length ?? 0) > 0);
        if (billSelect) {
            return `${billSelect.options.length} facture(s) — choisissez celle à payer.`;
        }
        if (journey === 'PREPAID')
            return 'Indiquez le compteur et le montant à recharger.';
        if (journey === 'OPEN_BILLS')
            return 'Renseignez les références pour retrouver la facture.';
        if (this.gatewayScreen?.message)
            return String(this.gatewayScreen.message);
        if (this.isBillLike)
            return 'Complétez les champs pour poursuivre le paiement.';
        return 'Complétez les champs pour poursuivre l’opération.';
    }
    get gatewayBillerName() {
        const a = this.session.answers();
        const n = this.selectedBiller()?.name || a['billerName'] || a['productName'];
        if (typeof n === 'string' && n.trim())
            return n;
        return this.isBillLike ? 'Facturier' : 'Opération';
    }
    get gatewayProductName() {
        const a = this.session.answers();
        // Hors facturier, la deuxième ligne du bandeau situe la destination plutôt
        // que de répéter le nom du produit déjà affiché au-dessus.
        const candidates = this.isBillLike
            ? [a['productName'], a['productJourneyCode']]
            : [a['destinationName'], a['productName'], a['productJourneyCode']];
        for (const c of candidates) {
            if (typeof c === 'string' && c.trim())
                return c;
        }
        return 'Produit';
    }
    get gatewayBillerIcon() {
        if (this.selectedBiller()?.icon)
            return this.selectedBiller().icon;
        return this.isBillLike ? 'receipt-outline' : 'paper-plane-outline';
    }
    get gatewayHeroAmount() {
        const fields = this.gatewayFormFields;
        const money = fields.filter((f) => f.type === 'MONEY' || f.code === 'amount');
        return money.length === 1 && fields.length <= 3;
    }
    get gatewayAmountChips() {
        return this.gatewayHeroAmount ? [1000, 2000, 5000, 10000] : [];
    }
    /** Libellé CTA issu des actions gateway (SUBMIT_FORM / primary), sinon Continuer. */
    get gatewaySubmitLabel() {
        const actions = this.gatewayScreen?.actions || [];
        const primary = actions.find((a) => String(a.style || '').toLowerCase() === 'primary') ||
            actions.find((a) => /SUBMIT/i.test(String(a.id || ''))) ||
            actions[0];
        const label = String(primary?.label || '').trim();
        return label || 'Continuer';
    }
    onGatewayFormSubmit(values) {
        this.gatewayFormSubmit.emit(values);
    }
    get canPayBill() {
        return !!this.referenceDraft.trim() && (this.amountNumber > 0 || !!this.selectedBiller()?.amount);
    }
    get step() {
        return this.session.currentStep();
    }
    get todayLabel() {
        const tag = this.i18n.locale() === 'en' ? 'en-GB' : 'fr-FR';
        return new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
    }
    /**
     * Code produit du paiement en cours — vide sur les parcours maquette
     * (ACCOUNT_SELECTOR, SEND_FORM…) qui n'ont pas encore d'ordre de paiement.
     */
    get productCode() {
        return String(this.session.paymentOrder()?.productCode || '').toUpperCase();
    }
    get isBillLike() {
        const code = this.productCode;
        // Sans code produit on retombe sur la seule indication disponible.
        return code ? BILL_LIKE_PRODUCTS.has(code) : !!this.session.answers()['billerName'];
    }
    get isTransferLike() {
        return !this.isBillLike && !NON_TRANSFER_PRODUCTS.has(this.productCode);
    }
    /** Clés brutes (français) — traduites par `| t` dans le template. */
    get partyLabel() {
        return this.isBillLike ? 'Fournisseur' : 'Bénéficiaire';
    }
    /** Vide quand le canal n'est pas connu — la ligne est alors masquée. */
    get channelLabel() {
        const explicit = this.session.answers()['channel'];
        if (explicit)
            return String(explicit);
        if (this.isBillLike)
            return 'Facturier';
        return this.productCode ? '' : 'Wallet à wallet';
    }
    get delayLabel() {
        return this.isBillLike ? 'Sous 2 min' : 'Immédiat';
    }
    /**
     * Comptes proposés par l'étape `ACCOUNT_SELECTOR` : ceux du client, sauf si
     * l'appelant en impose une liste.
     */
    get accountOptions() {
        if (this.accounts.length) {
            return this.accounts;
        }
        return this.clientAccounts
            .debitable()
            .map((a) => ({ id: a.id, label: a.name, type: a.rail }));
    }
    get sourceFromLabel() {
        return this.i18n.t('confirm.from', { name: this.i18n.t(this.sourceAccount()?.name || '') });
    }
    get sendLimitLine() {
        return this.i18n.t('journey.sendLimit', {
            used: (0, format_1.formatFcfa)(this.limitUsed),
            max: (0, format_1.formatFcfa)(this.limitMax)
        });
    }
    get billLimitLine() {
        return this.i18n.t('journey.billLimit', {
            paid: (0, format_1.formatFcfa)(59500),
            left: (0, format_1.formatFcfa)(43250)
        });
    }
    /** Nom affiché du bénéficiaire / fournisseur ; `fallback` ajoute le contact courant. */
    partyName(fallback = false) {
        const a = this.session.answers();
        const name = a['billerName'] || a['name'] || a['beneficiaryName'] || a['phoneNumber'];
        if (name)
            return String(name);
        if (!fallback)
            return '';
        // Jamais de contact fictif sur une opération réelle : mieux vaut ne rien afficher.
        return this.productCode ? '' : this.currentBeneficiary().name;
    }
    get amountNumber() {
        return this.amountDraft ? parseInt(this.amountDraft, 10) || 0 : 0;
    }
    get amountDisplay() {
        return this.amountNumber ? (0, format_1.formatAmount)(this.amountNumber) : '0';
    }
    get feeAmount() {
        return Math.round(this.amountNumber * this.feeRate);
    }
    get feeLabel() {
        if (!this.amountNumber)
            return this.i18n.t(this.feeNote);
        const fee = this.feeAmount;
        const delay = this.i18n.t(this.delay);
        return fee
            ? this.i18n.t('flow.feeLine', { fee: (0, format_1.formatFcfa)(fee), delay })
            : this.i18n.t('flow.noFeeLine', { delay });
    }
    get limitPct() {
        return Math.min(100, Math.round((this.limitUsed / this.limitMax) * 100));
    }
    get billTotalLabel() {
        return (0, format_1.formatAmount)(this.amountNumber);
    }
    get summaryEntries() {
        const labels = {
            sourceLabel: 'Compte source',
            name: 'Bénéficiaire',
            beneficiaryName: 'Bénéficiaire',
            phoneNumber: 'Téléphone',
            motif: 'Motif',
            reference: 'Référence client',
            billerCode: 'Code',
            billerName: 'Fournisseur'
        };
        return Object.entries(this.session.answers())
            .filter(([k]) => !['sourceAccountId', 'sourceType', 'amount'].includes(k))
            .map(([k, v]) => [labels[k] || k, String(v)]);
    }
    get feeBase() {
        return (0, format_1.formatAmount)(Number(this.session.answers()['amount'] ?? 0));
    }
    fmtFcfa(n) {
        return (0, format_1.formatFcfa)(n);
    }
    effectiveType(step) {
        return String(step.type).toUpperCase();
    }
    moneyChips(step) {
        const raw = step.meta?.['chips'];
        if (Array.isArray(raw) && raw.every((x) => typeof x === 'number')) {
            return raw;
        }
        return [5000, 10000, 25000, 50000];
    }
    pickAccount(acc) {
        this.session.patchAnswers({
            sourceType: acc.type,
            sourceAccountId: acc.id,
            sourceLabel: acc.label
        });
        this.session.next();
    }
    cycleBeneficiary() {
        this.beneficiaryIndex.update((i) => (i + 1) % this.beneficiaries.length);
    }
    cycleBiller() {
        this.billerIndex.update((i) => (i + 1) % this.billers.length);
    }
    confirmBeneficiary() {
        const b = this.currentBeneficiary();
        this.session.patchAnswers({
            name: b.name,
            beneficiaryName: b.name,
            phoneNumber: b.phone
        });
        this.session.next();
    }
    pressAmountKey(key) {
        if (!key || this.busy)
            return;
        if (key === '⌫') {
            this.amountDraft = this.amountDraft.slice(0, -1);
            return;
        }
        this.amountDraft = (this.amountDraft + key).slice(0, 8);
    }
    submitSendForm() {
        const b = this.currentBeneficiary();
        const amount = Number(this.amountDraft);
        if (!amount || amount < 1)
            return;
        this.session.patchAnswers({
            sourceType: 'CORIS_MONEY',
            sourceAccountId: this.sourceAccount()?.id || 'acc-cm-001',
            sourceLabel: this.sourceAccount()?.name || '',
            name: b.name,
            beneficiaryName: b.name,
            phoneNumber: b.phone,
            amount,
            channel: this.channelChips[this.channelIndex()],
            ...(this.motifDraft.trim() ? { motif: this.motifDraft.trim() } : {})
        });
        // CDC: crée l'ordre puis le plugin avance vers PIN
        this.createOrder.emit();
    }
    selectBiller(b) {
        this.selectedBiller.set(b);
        this.referenceDraft = b.reference || this.referenceDraft;
        this.amountDraft = String(b.amount ?? '');
    }
    pickBillerByCode(code, amountOverride) {
        const b = (0, billers_1.findBillerByCode)(code);
        if (!b)
            return;
        this.selectBiller({
            ...b,
            amount: amountOverride ?? b.amount
        });
    }
    clearBiller() {
        this.selectedBiller.set(null);
        this.clearProducts.emit();
    }
    submitBillForm() {
        const bill = this.selectedBiller();
        const amount = this.amountNumber || bill?.amount || 0;
        const reference = this.referenceDraft.trim();
        if (!bill || !reference || amount < 1)
            return;
        const src = this.payFromAccounts()[this.payFromIndex()] || this.sourceAccount();
        this.session.patchAnswers({
            billerCode: bill.code,
            billerName: bill.name,
            reference,
            amount,
            sourceType: 'CORIS_MONEY',
            sourceAccountId: src?.id || '',
            sourceLabel: src?.name || '',
            autoPay: this.autoPay()
        });
        this.createOrder.emit();
    }
    onForm(values) {
        this.session.patchAnswers(values);
        this.session.next();
    }
    confirmSummary() {
        this.createOrder.emit();
    }
    pressKey(key) {
        if (!key || this.busy || key === '00')
            return;
        const len = this.pinLength;
        if (key === '⌫') {
            this.pin.update((p) => p.slice(0, -1));
            return;
        }
        if (this.pin().length >= len)
            return;
        const next = (this.pin() + key).slice(0, len);
        this.pin.set(next);
        if (next.length === len) {
            this.confirmOtp.emit(next);
        }
    }
    pressBiometric() {
        if (this.busy || this.isOtpChallenge)
            return;
        this.pin.set('0000');
        this.confirmOtp.emit('0000');
    }
    clearPin() {
        this.pin.set('');
    }
    amountLabel(orderAmount) {
        const value = orderAmount ?? Number(this.session.answers()['amount'] ?? 0);
        return (0, format_1.formatFcfa)(value);
    }
    resultTitle(status) {
        if (status === 'SUCCESS') {
            if (this.isBillLike)
                return this.i18n.t('Facture payée');
            return this.i18n.t(this.isTransferLike ? 'Transfert envoyé' : 'Opération réussie');
        }
        if ((0, payment_models_1.isAmbiguousStatus)(status))
            return this.i18n.t('Transaction en cours');
        if (status === 'FAILED' || status === 'CANCELLED')
            return this.i18n.t('Échec de la transaction');
        return this.i18n.t('Transaction');
    }
    displayMessage(status) {
        if (status === 'UNKNOWN' || status === 'PENDING' || status === 'PROCESSING') {
            return this.i18n.t('Votre transaction est en cours de vérification.');
        }
        if (status === 'FAILED')
            return this.i18n.t('Le paiement a échoué.');
        if (status === 'SUCCESS') {
            const name = this.partyName();
            const amount = Number(this.session.answers()['amount'] ?? 0);
            if (name && amount && (this.isBillLike || this.isTransferLike)) {
                const params = { amount: (0, format_1.formatFcfa)(amount), name: this.i18n.t(name) };
                return this.i18n.t(this.isBillLike ? 'journey.billPaidBody' : 'journey.sentBody', params);
            }
            return this.i18n.t('Paiement effectué avec succès.');
        }
        return '';
    }
};
exports.P2JourneyRendererComponent = P2JourneyRendererComponent;
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "accounts", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "beneficiaries", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "billers", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "busy", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "billerGroups", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "catalogCategories", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "catalogBillers", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "catalogTitle", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "catalogHasMore", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "catalogLoading", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "catalogSelectedCategoryId", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "catalogSections", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "productSections", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "gatewayScreen", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "sourceAccounts", void 0);
__decorate([
    (0, core_1.Input)()
], P2JourneyRendererComponent.prototype, "sourceRail", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "createOrder", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "confirmOtp", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "done", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "catalogSearch", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "catalogFilterCategory", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "catalogLoadMore", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "billerSelect", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "productSelect", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "clearProducts", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "gatewayFormSubmit", void 0);
__decorate([
    (0, core_1.Output)()
], P2JourneyRendererComponent.prototype, "sourceAccountChange", void 0);
__decorate([
    (0, core_1.ViewChild)(p2_dynamic_form_component_1.P2DynamicFormComponent)
], P2JourneyRendererComponent.prototype, "gatewayForm", void 0);
exports.P2JourneyRendererComponent = P2JourneyRendererComponent = __decorate([
    (0, core_1.Component)({
        selector: 'p2-journey-renderer',
        standalone: true,
        imports: [
            angular_1.IonicModule,
            forms_1.FormsModule,
            translate_pipe_1.TranslatePipe,
            p2_dynamic_form_component_1.P2DynamicFormComponent,
            presentation_1.CmCatalogSectionsComponent
        ],
        template: `
    @if (step; as s) {
      @if (effectiveType(s) !== 'RESULT' && effectiveType(s) !== 'SEND_FORM' && effectiveType(s) !== 'BILL_FORM' && effectiveType(s) !== 'PIN' && effectiveType(s) !== 'GATEWAY_FORM') {
        <ion-progress-bar [value]="session.progress()" color="primary" />
        <h2 class="step-title">{{ (s.title || s.code) | t }}</h2>
      }

      @switch (effectiveType(s)) {
        @case ('ACCOUNT_SELECTOR') {
          <div class="stack">
            @for (acc of accountOptions; track acc.id) {
              <button type="button" class="cm-card pick-row" (click)="pickAccount(acc)">
                <div class="cm-avatar" style="background:#1a56db">{{ acc.label.charAt(0) }}</div>
                <div class="meta">
                  <strong>{{ acc.label | t }}</strong>
                  <div class="cm-muted">{{ acc.type | t }}</div>
                </div>
                <ion-icon name="chevron-forward-outline" color="medium" />
              </button>
            }
          </div>
        }

        @case ('BENEFICIARY_SELECTOR') {
          <label class="cm-field-label">{{ 'Bénéficiaire' | t }}</label>
          <button type="button" class="cm-card pick-row" (click)="cycleBeneficiary()">
            <div class="cm-avatar" style="background:#0b2a6b">{{ currentBeneficiary().initial }}</div>
            <div class="meta">
              <strong>{{ currentBeneficiary().name }}</strong>
              <div class="cm-muted">{{ currentBeneficiary().phone }}</div>
            </div>
            <ion-icon name="chevron-down-outline" color="medium" />
          </button>
          <button type="button" class="cta on" (click)="confirmBeneficiary()">{{ 'Continuer' | t }}</button>
        }

        <!-- TransferScreen-aligned SEND_FORM -->
        @case ('SEND_FORM') {
          <div class="send-screen">
            <div class="cm-gradient pattern send-header">
              <h1 class="send-title">{{ "Envoyer de l'argent" | t }}</h1>
              <p class="send-sub">{{ 'Vers un wallet, un compte bancaire ou un autre réseau' | t }}</p>
              <button type="button" class="source-pill">
                <ion-icon [name]="sourceAccount()?.icon || 'wallet-outline'" class="source-icon" />
                <span class="source-meta">
                  <span class="source-kicker">{{ 'Depuis' | t }} · {{ sourceAccount()?.name || '—' | t }}</span>
                </span>
                <ion-icon name="swap-vertical-outline" class="source-more" />
              </button>
              <div class="limit-track">
                <div class="limit-fill" [style.width.%]="limitPct"></div>
              </div>
              <p class="limit-line">{{ sendLimitLine }}</p>
            </div>

            <div class="send-body">
              <div class="chips-row">
                @for (label of channelChips; track label; let i = $index) {
                  <button
                    type="button"
                    class="channel-chip"
                    [class.on]="channelIndex() === i"
                    (click)="channelIndex.set(i)"
                  >
                    {{ label | t }}
                  </button>
                }
              </div>

              <label class="cm-field-label">{{ 'Bénéficiaire' | t }}</label>
              <div class="contacts-row">
                @for (b of beneficiaries; track b.phone; let i = $index) {
                  <button type="button" class="contact" (click)="beneficiaryIndex.set(i)">
                    <span class="contact-avatar" [class.on]="beneficiaryIndex() === i">{{ b.initial }}</span>
                    <span class="contact-name">{{ b.name }}</span>
                  </button>
                }
              </div>

              <div class="amount-block">
                <div class="amount-label">{{ 'MONTANT À ENVOYER' | t }}</div>
                <div class="amount-row">
                  <span class="amount-value" [class.empty]="!amountNumber">{{ amountDisplay }}</span>
                  <span class="amount-unit">F</span>
                </div>
                <div class="fee-pill">
                  <ion-icon name="time-outline" />
                  <span>{{ feeLabel }}</span>
                </div>
              </div>

              <div class="cm-keypad amount-pad">
                @for (k of amountKeys; track k) {
                  <button type="button" class="cm-key" [disabled]="busy" (click)="pressAmountKey(k)">
                    @if (k === '⌫') { <ion-icon name="backspace-outline" /> } @else { {{ k }} }
                  </button>
                }
              </div>

              <button
                type="button"
                class="cta"
                [class.on]="!!amountNumber"
                [disabled]="!amountNumber"
                (click)="submitSendForm()"
              >
                {{ 'Continuer' | t }}
              </button>
            </div>
          </div>
        }

        <!-- BillsScreen-aligned BILL_FORM (catalogue → détail) -->
        @case ('BILL_FORM') {
          <div class="bill-screen">
            <div class="cm-gradient pattern send-header">
              <h1 class="send-title">{{ (productSections.length ? 'Produits' : 'Facturier') | t }}</h1>
              <p class="send-sub">{{
                (productSections.length
                  ? 'Choisissez le produit à payer pour ce facturier.'
                  : 'Payez vos factures depuis votre portefeuille ou votre compte courant.') | t
              }}</p>
              <button type="button" class="source-pill">
                <ion-icon [name]="sourceAccount()?.icon || 'wallet-outline'" class="source-icon" />
                <span class="source-meta">
                  <span class="source-kicker">{{ 'Depuis' | t }} · {{ sourceAccount()?.name || '—' | t }}</span>
                </span>
                <ion-icon name="swap-vertical-outline" class="source-more" />
              </button>
              <div class="limit-track"><div class="limit-fill" style="width:58%"></div></div>
              <p class="limit-line">{{ billLimitLine }}</p>
            </div>

            <div class="bill-body">
              @if (productSections.length) {
                <div class="biller-card">
                  <span class="biller-icon"><ion-icon [name]="selectedBiller()?.icon || 'receipt-outline'" /></span>
                  <div class="biller-meta">
                    <strong>{{ billerCardTitle() | t }}</strong>
                    <small>{{ (selectedBiller()?.sub || 'Choisir un produit') | t }}</small>
                  </div>
                  <button type="button" class="link-btn" (click)="onClearProducts()">{{ 'Changer' | t }}</button>
                </div>
                <p class="section-kicker">{{ 'Choisir un produit' | t }}</p>
                <cm-catalog-sections
                  [sections]="productSections"
                  [listTitle]="''"
                  [loading]="catalogLoading"
                  (itemSelect)="onProductItemSelect($event)"
                />
              } @else if (!selectedBiller()) {
                @if (!billAlertClosed()) {
                  <div class="alert-card">
                    <div class="alert-top">
                      <ion-icon name="warning-outline" />
                      <div>
                        <strong>{{ '3 factures à payer ce mois' | t }}</strong>
                        <small>{{ '43 250 F au total · la plus proche échoit dans 7 jours' | t }}</small>
                      </div>
                      <button type="button" class="alert-close" (click)="billAlertClosed.set(true)">
                        <ion-icon name="close-outline" />
                      </button>
                    </div>
                    <div class="due-list">
                      @for (d of billsDue; track d.name) {
                        <button type="button" class="due-item" (click)="emitBillerFromDue(d)">
                          <ion-icon [name]="d.icon" />
                          <span class="due-meta">
                            <strong>{{ d.name | t }}</strong>
                            <small>{{ d.due | t }}</small>
                          </span>
                          <strong>{{ d.amount }}</strong>
                          <ion-icon name="chevron-forward-outline" class="chev" />
                        </button>
                      }
                    </div>
                  </div>
                }

                <cm-catalog-sections
                  [sections]="resolvedCatalogSections"
                  [search]="billSearch()"
                  [searchPlaceholder]="'Rechercher un facturier'"
                  [listTitle]="catalogTitle || ''"
                  [loading]="catalogLoading"
                  [hasMore]="catalogHasMore"
                  [selectedFilterId]="catalogSelectedCategoryId"
                  (itemSelect)="onCatalogItemSelect($event)"
                  (filterSelect)="onFilterChip($event)"
                  (searchChange)="onCatalogSearch($event)"
                  (loadMore)="catalogLoadMore.emit()"
                />
              } @else {
                <div class="biller-card">
                  <span class="biller-icon"><ion-icon [name]="selectedBiller()!.icon" /></span>
                  <div class="biller-meta">
                    <strong>{{ selectedBiller()!.name | t }}</strong>
                    <small>{{ selectedBiller()!.sub | t }}</small>
                  </div>
                  <button type="button" class="link-btn" (click)="clearBiller()">{{ 'Changer' | t }}</button>
                </div>
                <div class="wait-card">
                  <ion-spinner name="crescent" />
                  <p>{{ 'Chargement du parcours…' | t }}</p>
                </div>
              }
            </div>
          </div>
        }

        @case ('GATEWAY_FORM') {
          <div class="bill-screen gateway-screen">
            <div class="cm-gradient pattern send-header">
              <h1 class="send-title">{{ gatewayHeaderTitle | t }}</h1>
              <p class="send-sub">{{ gatewayHeaderSub | t }}</p>
              @if (isSourceStep) {
                <!-- Sur l'étape émetteur, la pastille montre le compte débité
                     et sert à en changer plutôt qu'à changer de facturier. -->
                <button
                  type="button"
                  class="source-pill"
                  [disabled]="!canChangeSourceAccount"
                  (click)="toggleSourcePicker()"
                >
                  <span class="biller-icon source-biller-icon">
                    <ion-icon [name]="debitAccount?.icon || 'wallet-outline'" />
                  </span>
                  <span class="source-meta">
                    <span class="source-kicker">{{ 'Compte à débiter' | t }}</span>
                    <span class="source-balance">{{ debitAccount?.name || '—' | t }}</span>
                  </span>
                  @if (canChangeSourceAccount) {
                    <ion-icon
                      [name]="sourcePickerOpen() ? 'chevron-up-outline' : 'swap-vertical-outline'"
                      class="source-more"
                    />
                  }
                </button>
              } @else {
                <button type="button" class="source-pill" (click)="onClearProducts()">
                  <span class="biller-icon source-biller-icon">
                    <ion-icon [name]="gatewayBillerIcon" />
                  </span>
                  <span class="source-meta">
                    <span class="source-kicker">{{ gatewayBillerName | t }}</span>
                    <span class="source-balance">{{ gatewayProductName | t }}</span>
                  </span>
                  <ion-icon name="swap-vertical-outline" class="source-more" />
                </button>
              }
            </div>

            <div class="bill-body">
              @if (sourcePickerOpen()) {
                <div class="stack source-picker">
                  @for (a of sourceAccounts; track a.id) {
                    <button
                      type="button"
                      class="cm-card pick-row"
                      (click)="chooseSourceAccount(a.id)"
                    >
                      <div class="cm-avatar source-avatar">
                        <ion-icon [name]="a.icon" />
                      </div>
                      <div class="meta">
                        <strong>{{ a.name | t }}</strong>
                        <div class="cm-muted">
                          @if (needsRestart(a)) {
                            {{ 'Autre réseau · le transfert repart du début' | t }}
                          } @else {
                            {{ a.sub | t }}
                          }
                        </div>
                      </div>
                      <ion-icon
                        [name]="a.id === debitAccount?.id ? 'radio-button-on' : 'radio-button-off'"
                        [color]="a.id === debitAccount?.id ? 'primary' : 'medium'"
                      />
                    </button>
                  }
                </div>
              }

              @if (gatewayScreen?.message) {
                <div class="info-card">
                  <ion-icon name="information-circle-outline" />
                  <p>{{ gatewayScreen!.message! | t }}</p>
                </div>
              }

              @if (gatewayDisplayHtml) {
                <div class="gateway-recap cm-card" [innerHTML]="gatewayDisplayHtml"></div>
              }

              @if (gatewayFormFields.length) {
                <div class="gateway-form-panel">
                  <p2-dynamic-form
                    [fields]="gatewayFormFields"
                    [initial]="session.answers()"
                    [heroAmount]="gatewayHeroAmount"
                    [chips]="gatewayAmountChips"
                    [submitLabel]="gatewaySubmitLabel"
                    (submitted)="onGatewayFormSubmit($event)"
                  />
                </div>
              } @else {
                <button
                  type="button"
                  class="cta gateway-cta"
                  [class.on]="!busy"
                  [disabled]="busy"
                  (click)="onGatewayFormSubmit({})"
                >
                  {{ gatewaySubmitLabel | t }}
                </button>
              }
            </div>
          </div>
        }

        @case ('FORM') {
          <p2-dynamic-form
            [fields]="s.fields || []"
            [initial]="session.answers()"
            (submitted)="onForm($event)"
          />
        }

        @case ('MONEY') {
          <p2-dynamic-form
            [fields]="s.fields || [{ code: 'amount', label: 'Montant à envoyer', type: 'MONEY', required: true, min: 1 }]"
            [initial]="session.answers()"
            [chips]="moneyChips(s)"
            [heroAmount]="true"
            (submitted)="onForm($event)"
          />
        }

        @case ('SUMMARY') {
          <div class="cm-card receipt">
            @for (entry of summaryEntries; track entry[0]) {
              <div class="row">
                <span>{{ entry[0] | t }}</span>
                <strong>{{ entry[1] | t }}</strong>
              </div>
            }
            <div class="cm-fee-box">
              <div class="fee-row"><span>{{ 'Montant' | t }}</span><span>{{ feeBase }} FCFA</span></div>
              <div class="fee-row total"><span>{{ 'Total' | t }}</span><span>{{ feeBase }} FCFA</span></div>
            </div>
          </div>
          <div class="cm-trust-row">
            <ion-icon name="shield-checkmark" />
            {{ 'Transaction sécurisée' | t }}
          </div>
          <button type="button" class="cta on" (click)="confirmSummary()">{{ 'Confirmer l’envoi' | t }}</button>
        }

        @case ('OTP') {
          <p class="cm-muted center">{{ 'Entrez le code reçu pour valider la transaction.' | t }}</p>
          <div class="cm-pin-dots">
            @for (i of pinSlots; track i) {
              <span class="cm-pin-dot" [class.filled]="pin().length > i"></span>
            }
          </div>
          <div class="cm-keypad">
            @for (k of amountKeys; track k) {
              <button type="button" class="cm-key" [disabled]="busy" (click)="pressKey(k)">
                @if (k === '⌫') { <ion-icon name="backspace-outline" /> } @else { {{ k }} }
              </button>
            }
          </div>
          <button type="button" class="forgot">{{ 'Code oublié ?' | t }}</button>
        }

        <!-- ConfirmScreen-aligned PIN / OTP gateway -->
        @case ('PIN') {
          <div class="pin-screen">
            <div class="cm-gradient pin-header">
              <h1 class="send-title">{{ (isOtpChallenge ? 'Validez le paiement' : "Confirmez l'opération") | t }}</h1>
              <p class="send-sub">{{ (isOtpChallenge
                ? 'Saisissez le code reçu par SMS pour confirmer.'
                : 'Vérifiez le récapitulatif, puis validez avec votre code secret.') | t }}</p>
              <div class="total-pill">
                <div>
                  <div class="source-kicker">{{ 'Total débité' | t }}</div>
                  <div class="total-value">{{ amountLabel() }}</div>
                </div>
                <div class="total-from">{{ sourceFromLabel }}</div>
              </div>
            </div>

            <div class="pin-body">
              <div class="pin-recap cm-card">
                @if (partyName(true)) {
                  <div class="row">
                    <span>{{ partyLabel | t }}</span>
                    <strong>{{ partyName(true) | t }}</strong>
                  </div>
                }
                @if (session.answers()['reference']) {
                  <div class="row">
                    <span>{{ 'Référence' | t }}</span>
                    <strong>{{ session.answers()['reference'] }}</strong>
                  </div>
                }
                @if (channelLabel) {
                  <div class="row">
                    <span>{{ 'Canal' | t }}</span>
                    <strong>{{ channelLabel | t }}</strong>
                  </div>
                }
                <div class="row">
                  <span>{{ 'Montant' | t }}</span>
                  <strong>{{ amountLabel() }}</strong>
                </div>
                <div class="row last">
                  <span>{{ 'Délai' | t }}</span>
                  <strong>{{ delayLabel | t }}</strong>
                </div>
              </div>

              <div class="pin-section">
                <p class="pin-label">{{ (isOtpChallenge ? 'Code de confirmation' : 'Saisissez votre code secret') | t }}</p>
                <div class="cm-pin-dots">
                  @for (i of pinSlots; track i) {
                    <span class="cm-pin-dot" [class.filled]="pin().length > i"></span>
                  }
                </div>
                @if (!isOtpChallenge) {
                  <button type="button" class="bio-row" [disabled]="busy" (click)="pressBiometric()">
                    <ion-icon name="finger-print-outline" />
                    {{ 'Valider par Face ID' | t }}
                  </button>
                }
              </div>

              <div class="cm-keypad">
                @for (k of pinKeys; track k) {
                  <button type="button" class="cm-key" [class.ghost]="k === ''" [disabled]="!k || busy" (click)="pressKey(k)">
                    @if (k === '⌫') { <ion-icon name="backspace-outline" /> } @else { {{ k }} }
                  </button>
                }
              </div>
              @if (!isOtpChallenge) {
                <button type="button" class="forgot">{{ 'Code PIN oublié ?' | t }}</button>
              }
            </div>
          </div>
        }

        <!-- SuccessScreen-aligned RESULT -->
        @case ('RESULT') {
          @if (session.paymentOrder(); as po) {
            <div class="success-screen cm-gradient" [class.ok]="po.status === 'SUCCESS'">
              <div class="success-center">
                <div class="cm-success-badge">✓</div>
                <p class="success-kicker">{{ resultTitle(po.status) }}</p>
                <p class="success-body">{{ po.message || displayMessage(po.status) }}</p>
                <div class="glass-receipt">
                  @if (partyName()) {
                    <div class="row">
                      <span>{{ partyLabel | t }}</span>
                      <strong>{{ partyName() | t }}</strong>
                    </div>
                  }
                  @if (po.amount || session.answers()['amount']) {
                    <div class="row"><span>{{ 'Montant' | t }}</span><strong>{{ amountLabel(po.amount?.value) }}</strong></div>
                  }
                  <div class="row"><span>{{ 'Date' | t }}</span><strong>{{ todayLabel }}</strong></div>
                  <div class="row"><span>{{ 'Référence' | t }}</span><strong>{{ po.paymentOrderId }}</strong></div>
                  <div class="row last">
                    <span class="status-key">{{ 'Statut' | t }}</span>
                    <strong class="status-ok">{{ (po.status === 'SUCCESS' ? 'Validée' : po.status) | t }}</strong>
                  </div>
                </div>
              </div>
              <div class="success-actions">
                <ion-button expand="block" class="cm-cta-accent" (click)="done.emit()">{{ 'Terminer' | t }}</ion-button>
                <ion-button expand="block" fill="outline" class="share-outline">
                  <ion-icon slot="start" name="share-outline" />
                  {{ 'Partager le reçu' | t }}
                </ion-button>
              </div>
            </div>
          }
        }

        @default {
          <p2-dynamic-form
            [fields]="s.fields || []"
            [initial]="session.answers()"
            (submitted)="onForm($event)"
          />
        }
      }
    }
  `,
        styles: `
    .step-title {
      margin: 0.85rem 0 1rem;
      font-family: var(--cm-display);
      font-size: 1.4rem;
      font-weight: 750;
      letter-spacing: -0.035em;
      color: var(--cm-ink);
    }
    .stack { display: flex; flex-direction: column; gap: 0.7rem; }
    .pick-row {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.85rem;
      border: 0;
      text-align: left;
      margin-bottom: 0.85rem;
      transition: transform 140ms var(--cm-ease);
    }
    .pick-row:active { transform: scale(0.985); }
    .source-picker { margin-bottom: 0.9rem; }
    .source-avatar { background: var(--cm-blue, #009fe3); font-size: 1.15rem; }
    .meta { flex: 1; min-width: 0; }
    .meta strong { letter-spacing: -0.01em; }
    .amount-shell {
      display: flex;
      align-items: center;
      padding-inline: 0.85rem;
    }
    .currency {
      font-weight: 750;
      color: var(--cm-muted);
    }
    .center {
      text-align: center;
      max-width: 16.5rem;
      margin: 0.35rem auto 0;
    }
    .forgot {
      display: block;
      margin: 1.6rem auto 0;
      border: 0;
      background: transparent;
      color: var(--cm-link);
      font-weight: 700;
    }
    .receipt .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 0.7rem 0;
      border-bottom: 1px solid var(--cm-line);
      font-size: 0.92rem;
    }
    .receipt .row:last-child { border-bottom: 0; }
    .receipt span { color: var(--cm-muted); font-weight: 500; }
    .receipt strong { letter-spacing: -0.01em; text-align: right; }

    /* —— SEND_FORM (TransferScreen) —— */
    .send-screen {
      margin: 0;
      padding-bottom: calc(24px + env(safe-area-inset-bottom));
      background: var(--cm-canvas);
      min-height: 100%;
    }
    .send-header {
      padding: 1.1rem 1.25rem 1.35rem;
      border-radius: 0 0 0 0;
    }
    .send-title {
      margin: 0 0 0.25rem;
      font-family: var(--cm-display);
      font-size: 1.55rem;
      font-weight: 800;
      letter-spacing: -0.04em;
      color: #fff;
    }
    .send-sub {
      margin: 0 0 0.9rem;
      font-size: 0.78rem;
      font-weight: 500;
      line-height: 1.4;
      color: rgba(255, 255, 255, 0.72);
    }
    .source-pill {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.7rem;
      padding: 0.8rem;
      border: 0;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.12);
      color: #fff;
      text-align: left;
    }
    .source-icon {
      font-size: 1.35rem;
      color: var(--cm-accent);
      flex-shrink: 0;
    }
    .source-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .source-kicker {
      font-size: 0.65rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.66);
    }
    .source-balance {
      margin-top: 0.15rem;
      font-size: 1.05rem;
      font-weight: 800;
    }
    .source-more { font-size: 1.2rem; opacity: 0.8; flex-shrink: 0; }
    .limit-track {
      height: 5px;
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.2);
      overflow: hidden;
      margin-top: 0.9rem;
    }
    .limit-fill {
      height: 100%;
      background: var(--cm-accent);
      border-radius: 3px;
    }
    .limit-line {
      margin: 0.45rem 0 0;
      font-size: 0.68rem;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.76);
    }
    .send-body { padding: 1.15rem 1.25rem 0; }
    .chips-row {
      display: flex;
      gap: 0.5rem;
      overflow-x: auto;
      margin: 0 -1.25rem 1.1rem;
      padding: 0 1.25rem;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    .chips-row::-webkit-scrollbar { display: none; }
    .channel-chip {
      flex-shrink: 0;
      padding: 0.55rem 0.9rem;
      border-radius: 12px;
      border: 1px solid var(--cm-line);
      background: #fff;
      color: var(--cm-muted);
      font-size: 0.78rem;
      font-weight: 800;
      white-space: nowrap;
    }
    .channel-chip.on {
      background: var(--cm-blue);
      border-color: var(--cm-blue);
      color: #fff;
    }
    .contacts-row {
      display: flex;
      gap: 0.6rem;
      margin-bottom: 1.1rem;
    }
    .contact {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
      border: 0;
      background: transparent;
      padding: 0;
      min-width: 0;
    }
    .contact-avatar {
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: #fff4b8;
      color: #6b5a00;
      border: 2px solid transparent;
      display: grid;
      place-items: center;
      font-size: 0.85rem;
      font-weight: 800;
    }
    .contact-avatar.on { border-color: var(--cm-blue); }
    .contact-name {
      font-size: 0.68rem;
      font-weight: 600;
      color: var(--cm-muted);
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .amount-block {
      text-align: center;
      padding: 0.35rem 0 0.5rem;
    }
    .amount-label {
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: var(--cm-label);
    }
    .amount-row {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 0.35rem;
      margin-top: 0.45rem;
    }
    .amount-value {
      font-family: var(--cm-display);
      font-size: 3.1rem;
      font-weight: 800;
      letter-spacing: -0.04em;
      line-height: 1;
      color: var(--cm-ink);
    }
    .amount-value.empty { color: #d3dfe7; }
    .amount-unit {
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--cm-label);
      padding-bottom: 0.35rem;
    }
    .fee-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      margin-top: 0.75rem;
      padding: 0.5rem 0.75rem;
      border-radius: 99px;
      background: var(--cm-canvas);
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--cm-muted);
    }
    .fee-pill ion-icon { color: var(--cm-link); font-size: 1.05rem; }
    .amount-pad {
      margin: 0.9rem auto 1rem;
      max-width: none;
    }

    /* —— BILL / Facturier —— */
    .bill-screen { margin: 0 -14px; }
    .bill-body { padding: 1.15rem 1.25rem 1.5rem; }
    .biller-card {
      display: flex; align-items: center; gap: 0.8rem;
      padding: 1rem; border-radius: 18px; border: 1px solid var(--cm-line);
      background: #fff; margin-bottom: 1rem;
    }
    .biller-icon {
      width: 44px; height: 44px; border-radius: 14px; background: var(--cm-canvas);
      display: grid; place-items: center; color: var(--cm-ink); font-size: 1.25rem;
    }
    .biller-meta { flex: 1; min-width: 0; }
    .biller-meta strong { display: block; font-size: 0.95rem; color: var(--cm-ink); }
    .biller-meta small { display: block; margin-top: 0.15rem; color: var(--cm-label); font-size: 0.75rem; }
    .link-btn { border: 0; background: transparent; color: var(--cm-link); font-weight: 700; font-size: 0.82rem; }
    .ref-box {
      display: flex; align-items: center; gap: 0.55rem;
      height: 56px; padding: 0 0.9rem; border-radius: 14px;
      background: var(--cm-canvas); border: 1.5px solid var(--cm-line); margin-bottom: 0.85rem;
    }
    .ref-box ion-input { flex: 1; --padding-start: 0; font-weight: 700; }
    .due-card {
      border: 1px solid var(--cm-line); border-radius: 20px; padding: 1rem; background: #fff; margin-bottom: 1rem;
    }
    .due-top { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; }
    .due-kicker { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; color: var(--cm-label); }
    .due-amount { margin-top: 0.2rem; font-size: 1.85rem; font-weight: 800; letter-spacing: -0.04em; color: var(--cm-link); }
    .due-pill {
      padding: 0.4rem 0.7rem; border-radius: 999px; background: #fff4b8;
      color: #6b5a00; font-size: 0.72rem; font-weight: 800; white-space: nowrap;
    }
    .due-row {
      display: flex; justify-content: space-between; gap: 1rem;
      margin-top: 0.85rem; padding-top: 0.85rem; border-top: 1px solid var(--cm-line-soft);
      font-size: 0.88rem;
    }
    .due-row span { color: var(--cm-faint); font-weight: 600; }
    .due-row strong { color: var(--cm-ink); }
    .pay-from { display: grid; grid-template-columns: 1fr 1fr; gap: 0.55rem; margin-bottom: 1rem; }
    .pay-chip {
      text-align: left; border: 1.5px solid var(--cm-line); background: #fff;
      border-radius: 16px; padding: 0.8rem;
    }
    .pay-chip.on { background: var(--cm-blue); border-color: var(--cm-blue); color: #fff; }
    .pay-chip strong { display: block; font-size: 0.78rem; }
    .pay-chip small { display: block; margin-top: 0.2rem; font-size: 0.7rem; opacity: 0.8; }
    .hist { padding: 0.2rem 0.4rem; border-radius: 18px; margin-bottom: 0.85rem; }
    .hist-row {
      display: flex; align-items: center; gap: 0.75rem; padding: 0.8rem 0.5rem;
      border-bottom: 1px solid var(--cm-line-soft);
    }
    .hist-row.last { border-bottom: 0; }
    .hist-icon {
      width: 34px; height: 34px; border-radius: 11px; background: var(--cm-mint-soft);
      color: var(--cm-mint); display: grid; place-items: center;
    }
    .hist-meta { flex: 1; }
    .hist-meta strong { display: block; font-size: 0.85rem; }
    .hist-meta small { display: block; font-size: 0.7rem; color: var(--cm-label); }
    .hist-amt { font-size: 0.85rem; }
    .auto-pay {
      display: flex; align-items: center; gap: 0.75rem; padding: 0.85rem;
      border: 1px solid var(--cm-line); border-radius: 18px; background: #fff; margin-bottom: 1rem;
    }
    .auto-icon {
      width: 40px; height: 40px; border-radius: 14px; background: var(--cm-canvas);
      display: grid; place-items: center; color: var(--cm-ink); font-size: 1.15rem;
    }
    .auto-txt { flex: 1; }
    .auto-txt strong { display: block; font-size: 0.88rem; }
    .auto-txt small { display: block; margin-top: 0.15rem; font-size: 0.7rem; color: var(--cm-label); }
    .footnote {
      margin: 0.7rem 0 0; text-align: center; font-size: 0.72rem;
      color: var(--cm-dim); font-weight: 500; line-height: 1.35;
    }
    .alert-card {
      border-radius: 16px; border: 1px solid #f2d98a; background: #fff9e3;
      padding: 0.9rem; margin-bottom: 1rem;
    }
    .alert-top { display: flex; align-items: flex-start; gap: 0.65rem; }
    .alert-top > ion-icon { color: #8a6a00; font-size: 1.25rem; margin-top: 0.1rem; }
    .alert-top strong { display: block; font-size: 0.88rem; color: #5e4a00; }
    .alert-top small { display: block; margin-top: 0.2rem; font-size: 0.75rem; color: #6b5a00; font-weight: 600; }
    .alert-close { border: 0; background: transparent; color: #8a6a00; font-size: 1.2rem; }
    .due-list { display: grid; gap: 0.45rem; margin-top: 0.75rem; }
    .due-item {
      display: flex; align-items: center; gap: 0.65rem; width: 100%;
      padding: 0.65rem 0.7rem; border-radius: 13px; border: 1px solid #f1e3b8;
      background: #fff; text-align: left; color: var(--cm-ink);
    }
    .due-item > ion-icon { color: #8a6a00; font-size: 1.15rem; }
    .due-meta { flex: 1; min-width: 0; }
    .due-meta strong { display: block; font-size: 0.85rem; }
    .due-meta small { display: block; font-size: 0.7rem; color: var(--cm-label); }
    .due-item .chev { color: var(--cm-dim); }
    .section-kicker {
      margin: 0 0 0.55rem;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--cm-label);
    }
    .wait-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      padding: 2rem 1rem;
      border-radius: 18px;
      border: 1px solid var(--cm-line);
      background: #fff;
      color: var(--cm-muted);
      font-weight: 600;
      font-size: 0.88rem;
    }
    .wait-card p { margin: 0; }
    .gateway-screen .source-biller-icon {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.16);
      color: var(--cm-accent);
      font-size: 1.2rem;
      flex-shrink: 0;
    }
    .gateway-screen .source-balance {
      margin-top: 0.15rem;
      font-size: 0.95rem;
      font-weight: 800;
      color: #fff;
    }
    .info-card {
      display: flex;
      align-items: flex-start;
      gap: 0.65rem;
      padding: 0.9rem 1rem;
      margin-bottom: 1rem;
      border-radius: 16px;
      border: 1px solid var(--cm-line);
      background: #fff;
      color: var(--cm-ink);
    }
    .info-card ion-icon {
      font-size: 1.25rem;
      color: var(--cm-link);
      margin-top: 0.1rem;
      flex-shrink: 0;
    }
    .info-card p {
      margin: 0;
      font-size: 0.86rem;
      font-weight: 600;
      line-height: 1.4;
      color: var(--cm-ink);
    }
    /*
     * Récapitulatif HTML fourni par le backend (htmlelement du schéma).
     * Injecté via innerHTML : il ne porte pas les attributs d'encapsulation,
     * d'où ::ng-deep pour styler ses balises.
     */
    .gateway-recap {
      padding: 1rem 1.1rem;
      margin-bottom: 1rem;
      color: var(--cm-ink);
    }
    .gateway-recap ::ng-deep h3 {
      margin: 0 0 0.35rem;
      font-size: 1rem;
      font-weight: 800;
    }
    .gateway-recap ::ng-deep p {
      margin: 0 0 0.75rem;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--cm-ink-soft);
    }
    .gateway-recap ::ng-deep ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .gateway-recap ::ng-deep li {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.55rem 0;
      font-size: 0.88rem;
      font-weight: 700;
      border-bottom: 1px solid var(--cm-line);
    }
    .gateway-recap ::ng-deep li:last-child {
      border-bottom: 0;
    }
    .gateway-recap ::ng-deep li strong {
      font-weight: 600;
      color: var(--cm-ink-soft);
    }
    .gateway-form-panel {
      padding: 0.15rem 0 0.5rem;
    }
    .gateway-form-panel ::ng-deep form {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }
    .gateway-form-panel ::ng-deep .cm-field-label {
      margin-top: 0.35rem;
    }
    .gateway-cta {
      margin-top: 0.65rem;
    }
    /* Même CTA que shell/flow (transfert). */
    :host button.cta,
    .gateway-form-panel ::ng-deep button.cta {
      display: block;
      width: 100%;
      height: 56px;
      margin-top: 0.65rem;
      padding: 0;
      border: 0;
      border-radius: 16px;
      background: var(--cm-line, #e3edf4) !important;
      color: var(--cm-faint, #7c8b96) !important;
      font-family: inherit;
      font-size: 1.05rem;
      font-weight: 800;
      letter-spacing: -0.01em;
      line-height: 56px;
      text-align: center;
      cursor: pointer;
      -webkit-appearance: none;
      appearance: none;
    }
    :host button.cta.on,
    .gateway-form-panel ::ng-deep button.cta.on {
      background: var(--cm-blue, #009fe3) !important;
      color: var(--cm-on-blue, #ffffff) !important;
    }
    :host button.cta:disabled,
    .gateway-form-panel ::ng-deep button.cta:disabled {
      opacity: 0.95;
      cursor: default;
    }
    :host button.cta.on:active,
    .gateway-form-panel ::ng-deep button.cta.on:active {
      transform: scale(0.985);
    }
    .gateway-form-panel ::ng-deep .check-row {
      padding: 0.85rem 1rem;
      border-radius: 16px;
      border: 1px solid var(--cm-line);
      background: #fff;
      margin: 0.55rem 0 0.35rem;
    }
    .favs { display: flex; gap: 0.55rem; overflow-x: auto; margin: 0 -1.25rem 1rem; padding: 0 1.25rem; scrollbar-width: none; }
    .favs::-webkit-scrollbar { display: none; }
    .fav {
      width: 104px; flex-shrink: 0; text-align: left; border: 1px solid var(--cm-line);
      background: #fff; border-radius: 18px; padding: 0.8rem;
    }
    .fav-icon {
      width: 36px; height: 36px; border-radius: 12px; background: var(--cm-canvas);
      color: var(--cm-link); display: grid; place-items: center; font-size: 1.05rem;
    }
    .fav strong { display: block; margin-top: 0.55rem; font-size: 0.78rem; color: var(--cm-ink); }
    .fav small { display: block; margin-top: 0.15rem; font-size: 0.66rem; color: var(--cm-label); }
    .search-box {
      display: flex; align-items: center; gap: 0.5rem; height: 50px;
      padding: 0 0.9rem; border-radius: 14px; background: var(--cm-canvas); margin-bottom: 0.85rem;
    }
    .search-box ion-icon { color: var(--cm-faint); font-size: 1.2rem; }
    .search-box ion-input { flex: 1; --padding-start: 0; }
    .chips-row.cats { margin: 0 -1.25rem 0.5rem; padding: 0 1.25rem; }
    .group-head {
      display: flex; justify-content: space-between; align-items: baseline;
      margin: 1.1rem 0 0.55rem; font-size: 0.72rem; font-weight: 800;
      letter-spacing: 0.06em; text-transform: uppercase; color: var(--cm-label);
    }
    .group-head small { text-transform: none; letter-spacing: 0; color: var(--cm-dim); font-weight: 700; }
    .group-list { padding: 0.15rem 0.35rem; border-radius: 18px; }
    .list-row {
      width: 100%; display: flex; align-items: center; gap: 0.8rem;
      padding: 0.85rem 0.5rem; border: 0; background: transparent;
      border-bottom: 1px solid var(--cm-line-soft); text-align: left;
    }
    .list-row.last { border-bottom: 0; }
    .list-icon {
      width: 42px; height: 42px; border-radius: 14px; background: var(--cm-canvas);
      display: grid; place-items: center; color: var(--cm-ink); font-size: 1.2rem;
    }
    .list-txt { flex: 1; }
    .list-txt strong { display: block; font-size: 0.9rem; color: var(--cm-ink); }
    .list-txt small { display: block; margin-top: 0.15rem; font-size: 0.72rem; color: var(--cm-label); }
    .empty {
      padding: 2.5rem 1rem; text-align: center; color: var(--cm-label);
      display: flex; flex-direction: column; align-items: center; gap: 0.35rem;
    }
    .empty ion-icon { font-size: 2rem; color: var(--cm-dim); }
    .empty strong { color: var(--cm-ink); font-size: 0.92rem; }

    /* —— PIN —— */
    .pin-screen { padding-top: 0; margin: 0 -14px; }
    .pin-header {
      padding: calc(0.75rem + env(safe-area-inset-top)) 1.25rem 1.25rem;
    }
    .total-pill {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 0.75rem;
      margin-top: 0.35rem;
      padding: 0.85rem;
      border-radius: 14px;
      background: rgba(255,255,255,0.12);
    }
    .total-value {
      margin-top: 0.25rem;
      font-size: 1.55rem;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #fff;
    }
    .total-from {
      font-size: 0.72rem;
      font-weight: 600;
      color: rgba(255,255,255,0.76);
      padding-bottom: 0.2rem;
      text-align: right;
    }
    .pin-body { padding: 1.1rem 1.25rem 1.5rem; }
    .pin-recap {
      margin-bottom: 1.1rem;
      border-radius: 18px;
    }
    .pin-recap .row {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.7rem 0;
      border-bottom: 1px solid var(--cm-line-soft);
      font-size: 0.9rem;
    }
    .pin-recap .row.last { border-bottom: 0; }
    .pin-recap span { color: var(--cm-muted); font-weight: 600; }
    .pin-recap strong { color: var(--cm-ink); text-align: right; }
    .pin-section {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      margin: 0.5rem 0 0.25rem;
    }
    .pin-label {
      margin: 0;
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--cm-muted);
    }
    .bio-row {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.5rem 0.9rem;
      border: 0;
      border-radius: 99px;
      background: var(--cm-canvas);
      color: var(--cm-link);
      font-size: 0.78rem;
      font-weight: 800;
      min-height: 36px;
    }
    .bio-row ion-icon { font-size: 1.15rem; }

    /* —— RESULT (SuccessScreen) —— */
    .success-screen {
      margin: 0;
      min-height: 100dvh;
      padding: 3.5rem 1.5rem calc(1.5rem + env(safe-area-inset-bottom));
      display: flex;
      flex-direction: column;
      color: #fff;
    }
    .success-screen.ok {
      background-color: var(--cm-header-bg);
      background-image: var(--cm-header-glow), var(--cm-header-grad);
    }
    .success-center {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.85rem;
      text-align: center;
    }
    .success-kicker {
      margin: 0;
      font-size: 0.95rem;
      font-weight: 700;
      color: rgba(255, 255, 255, 0.72);
    }
    .success-body {
      margin: 0;
      max-width: 18rem;
      font-size: 0.9rem;
      font-weight: 600;
      line-height: 1.45;
      color: rgba(255, 255, 255, 0.8);
    }
    .glass-receipt {
      width: 100%;
      margin-top: 0.5rem;
      border-radius: 20px;
      background: rgba(255, 255, 255, 0.1);
      padding: 0.35rem 1rem 0.25rem;
      text-align: left;
    }
    .glass-receipt .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.9rem;
      padding: 0.7rem 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      font-size: 0.85rem;
    }
    .glass-receipt .row.last { border-bottom: 0; padding-top: 0.75rem; }
    .glass-receipt span { color: rgba(255, 255, 255, 0.66); font-weight: 600; }
    .glass-receipt strong { color: #fff; font-weight: 700; text-align: right; }
    .glass-receipt .status-key { color: #fff; font-weight: 800; }
    .glass-receipt .status-ok { color: var(--cm-accent); font-weight: 800; }
    .success-actions {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      padding-top: 1.25rem;
    }
    .share-outline {
      --color: #fff;
      --border-color: rgba(255, 255, 255, 0.35);
      --background: transparent;
    }
  `
    })
], P2JourneyRendererComponent);
