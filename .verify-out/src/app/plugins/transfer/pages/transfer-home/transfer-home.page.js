"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransferHomePage = void 0;
const core_1 = require("@angular/core");
const router_1 = require("@angular/router");
const angular_1 = require("@ionic/angular");
const rxjs_1 = require("rxjs");
const payment2_api_client_1 = require("../../../../core/api/payment2-api.client");
const auth_service_1 = require("../../../../core/auth/auth.service");
const format_1 = require("../../../../core/coris-data/format");
const error_normalizer_service_1 = require("../../../../core/error/error-normalizer.service");
const i18n_service_1 = require("../../../../core/i18n/i18n.service");
const translate_pipe_1 = require("../../../../core/i18n/translate.pipe");
const idempotency_service_1 = require("../../../../core/idempotency/idempotency.service");
const gateway_screen_driver_service_1 = require("../../../../core/journey/gateway-screen-driver.service");
const journey_session_service_1 = require("../../../../core/journey/journey-session.service");
const product_catalog_service_1 = require("../../../../core/catalog/product-catalog.service");
const client_accounts_service_1 = require("../../../../core/accounts/client-accounts.service");
const cm_catalog_sections_component_1 = require("../../../../shell/presentation/cm-catalog-sections.component");
const catalog_mapper_1 = require("../../../../shell/presentation/catalog-mapper");
const p2_journey_renderer_component_1 = require("../../../../shared/components/p2-journey-renderer.component");
const p2_loader_component_1 = require("../../../../shared/components/p2-loader.component");
const product_1 = require("../../product");
/**
 * Rail émetteur de repli, si le catalogue est injoignable et que le client n'a
 * aucun compte : le wallet est le rail par défaut du produit côté payment-2.
 */
const FALLBACK_SOURCE_RAIL = 'CORIS_MONEY';
/**
 * Champ que la section de présentation alimente. C'est payment-2 qui déclare ce
 * `bindsTo`, donc la page reconnaît la section par son rôle et non par son id.
 */
const DESTINATION_BINDING = 'destinationProvider';
/** Item de présentation → destination, les bornes voyageant dans `meta`. */
function toDestination(item) {
    const meta = item.meta ?? {};
    const num = (v) => (typeof v === 'number' ? v : Number(v) || null);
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
/**
 * Emplacements d'affichage, pas des étapes métier : le produit compte treize
 * étapes côté payment-2, mais elles arrivent toutes en `IntegrationScreen` que
 * le renderer place dans l'une de ces trois surfaces.
 */
const DISPLAY_STEPS = [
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
let TransferHomePage = class TransferHomePage {
    constructor() {
        this.api = (0, core_1.inject)(payment2_api_client_1.Payment2ApiClient);
        this.auth = (0, core_1.inject)(auth_service_1.AuthService);
        this.driver = (0, core_1.inject)(gateway_screen_driver_service_1.GatewayScreenDriverService);
        this.catalog = (0, core_1.inject)(product_catalog_service_1.ProductCatalogService);
        this.clientAccounts = (0, core_1.inject)(client_accounts_service_1.ClientAccountsService);
        this.idempotency = (0, core_1.inject)(idempotency_service_1.IdempotencyService);
        this.errors = (0, core_1.inject)(error_normalizer_service_1.ErrorNormalizerService);
        this.i18n = (0, core_1.inject)(i18n_service_1.I18nService);
        this.toast = (0, core_1.inject)(angular_1.ToastController);
        this.alerts = (0, core_1.inject)(angular_1.AlertController);
        this.router = (0, core_1.inject)(router_1.Router);
        this.session = (0, core_1.inject)(journey_session_service_1.JourneySessionService);
        this.loading = (0, core_1.signal)(true);
        this.busy = (0, core_1.signal)(false);
        /** Vrai dès que le paiement existe côté payment-2 : le parcours prend la main. */
        this.started = (0, core_1.signal)(false);
        this.destinations = (0, core_1.signal)([]);
        this.destination = (0, core_1.signal)(null);
        /** Section de présentation servie par le produit, absente en mode repli. */
        this.destinationSection = (0, core_1.signal)(null);
        /**
         * Sections à rendre : celle du produit si elle existe, sinon une liste
         * verticale composée localement. Le choix courant y est injecté pour que le
         * presenter marque la carte retenue.
         */
        this.destinationSections = (0, core_1.computed)(() => {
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
        this.productName = (0, core_1.signal)(product_1.TRANSFER_FALLBACK_NAME);
        /**
         * Rail du compte que le client a choisi, retenu s'il figure parmi les
         * émetteurs déclarés au casting. Il fixe le `provider` du paiement, donc le
         * formulaire émetteur que payment-2 servira.
         */
        this.sourceRail = (0, core_1.signal)(FALLBACK_SOURCE_RAIL);
        /** Rails que le casting du produit accepte comme émetteurs. */
        this.eligibleRails = (0, core_1.signal)([]);
        /**
         * Comptes proposables au débit : tous les comptes débitables dont le rail est
         * accepté par le produit. Ceux d'un autre rail que le paiement en cours
         * imposent de le recréer, ce que la page demande à confirmer.
         */
        this.sourceAccounts = (0, core_1.computed)(() => {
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
        this.debitAccount = (0, core_1.computed)(() => {
            const active = this.clientAccounts.active();
            const candidates = this.sourceAccounts();
            if (active && candidates.some((a) => a.id === active.id)) {
                return active;
            }
            return candidates[0] ?? active;
        });
        this.canChangeDebitAccount = (0, core_1.computed)(() => this.sourceAccounts().length > 1);
        this.minAmount = (0, core_1.computed)(() => Number(this.destination()?.minAmount ?? 0) || 0);
        this.maxAmount = (0, core_1.computed)(() => Number(this.destination()?.maxAmount ?? 0) || 0);
        this.canStart = (0, core_1.computed)(() => !!this.destination() && !this.busy());
        /** Bornes annoncées par le participant choisi, saisie du montant faite plus loin. */
        this.limitsLabel = (0, core_1.computed)(() => {
            const min = this.minAmount();
            const max = this.maxAmount();
            if (!min && !max)
                return '';
            const between = this.i18n.t('Entre');
            const and = this.i18n.t('et');
            return `${between} ${(0, format_1.formatFcfa)(min)} ${and} ${(0, format_1.formatFcfa)(max)}`;
        });
    }
    get stepType() {
        return String(this.session.currentStep()?.type || '').toUpperCase();
    }
    get hideHeader() {
        return this.started() && this.stepType === 'RESULT';
    }
    get minimalChrome() {
        return this.started() && this.stepType === 'GATEWAY_FORM';
    }
    get immersive() {
        if (!this.started())
            return false;
        return this.stepType === 'GATEWAY_FORM' || this.stepType === 'PIN' || this.stepType === 'RESULT';
    }
    get title() {
        if (!this.started())
            return this.productName();
        if (this.stepType === 'GATEWAY_FORM') {
            return this.session.gatewayScreen()?.title || 'Saisie';
        }
        return this.session.currentStep()?.title || this.productName();
    }
    async ngOnInit() {
        try {
            await this.auth.ensurePayment2Session();
            await this.clientAccounts.load();
            const { attemptId } = this.idempotency.newAttempt();
            const journey = await this.catalog.journey(product_1.TRANSFER_PRODUCT_CODE, DISPLAY_STEPS, product_1.TRANSFER_FALLBACK_NAME);
            this.productName.set(journey.name);
            this.session.start(journey, attemptId);
            const product = await this.catalog.resolve(product_1.TRANSFER_PRODUCT_CODE);
            this.eligibleRails.set(product?.sourceRails ?? []);
            await this.syncRailWithActiveAccount();
            const receivers = await this.loadDestinations();
            this.destinations.set(receivers);
            // Destination proposée : le rail de l'émetteur quand il peut recevoir —
            // wallet à wallet, le cas courant —, sinon le wallet, sinon le premier.
            this.destination.set(receivers.find((d) => d.code === this.sourceRail()) ||
                receivers.find((d) => d.code === FALLBACK_SOURCE_RAIL) ||
                receivers[0] ||
                null);
        }
        catch (e) {
            await this.showToast(this.errors.normalize(e).message);
        }
        finally {
            this.loading.set(false);
        }
    }
    /**
     * L'onglet reste monté entre deux visites : sans ce rappel, un changement de
     * compte fait à l'accueil après la première ouverture ne serait jamais vu.
     * Tant que le paiement n'existe pas, l'émetteur suit donc le compte actif.
     */
    async ionViewWillEnter() {
        if (this.loading() || this.started())
            return;
        await this.syncRailWithActiveAccount();
    }
    ngOnDestroy() {
        this.driver.stopPolling();
        this.session.reset();
    }
    /**
     * Destinations du transfert.
     *
     * Le produit les décrit lui-même dans sa présentation payment-2 : la section
     * dit quoi afficher (les participants du rôle `DESTINATION`) et comment
     * (`displayKind`). Tant qu'un produit n'a pas de présentation, on retombe sur
     * l'endpoint historique et sur une liste verticale.
     */
    async loadDestinations() {
        const layout = await (0, rxjs_1.firstValueFrom)(this.api.getProductCatalog(product_1.TRANSFER_PRODUCT_CODE));
        const section = (layout.sections || []).find((s) => s.bindsTo === DESTINATION_BINDING && (s.items?.length ?? 0) > 0);
        if (section) {
            this.destinationSection.set((0, catalog_mapper_1.mapGatewayCatalogSection)(section));
            return (section.items || []).map(toDestination);
        }
        this.destinationSection.set(null);
        const all = await (0, rxjs_1.firstValueFrom)(this.api.listTransferDestinations());
        return all.filter((d) => d.canReceive !== false);
    }
    /** Aligne le rail émetteur sur le compte actif, filtré par le casting produit. */
    async syncRailWithActiveAccount() {
        const rail = await this.catalog.resolveSourceRail(product_1.TRANSFER_PRODUCT_CODE, this.clientAccounts.active()?.rail);
        this.sourceRail.set(rail || FALLBACK_SOURCE_RAIL);
    }
    /**
     * Changement de compte avant le lancement : rien n'existe encore côté
     * payment-2, il suffit de retenir le choix et de réaligner le rail.
     */
    async changeDebitAccount() {
        const candidates = this.sourceAccounts();
        if (candidates.length < 2)
            return;
        const current = this.debitAccount()?.id;
        const alert = await this.alerts.create({
            header: this.i18n.t('Compte à débiter'),
            inputs: candidates.map((a) => ({
                type: 'radio',
                label: `${a.name} · ${(0, format_1.formatFcfa)(a.amount)}`,
                value: a.id,
                checked: a.id === current
            })),
            buttons: [
                { text: this.i18n.t('Annuler'), role: 'cancel' },
                { text: this.i18n.t('Choisir'), role: 'confirm' }
            ]
        });
        await alert.present();
        const { role, data } = await alert.onDidDismiss();
        const chosen = data?.values;
        if (role !== 'confirm' || !chosen || chosen === current)
            return;
        this.clientAccounts.select(chosen);
        await this.syncRailWithActiveAccount();
    }
    /** Item choisi dans la section de présentation → destination du paiement. */
    selectDestinationItem(item) {
        const code = String(item.meta?.['code'] ?? item.id);
        const found = this.destinations().find((d) => d.code === code);
        if (found) {
            this.destination.set(found);
        }
    }
    /** Crée le paiement puis laisse le gateway dérouler ses écrans. */
    async start() {
        const dest = this.destination();
        const attemptId = this.session.attemptId();
        if (!dest || !attemptId)
            return;
        this.busy.set(true);
        try {
            const screen = await (0, rxjs_1.firstValueFrom)(this.api.startProduct(product_1.TRANSFER_PRODUCT_CODE, {
                provider: this.sourceRail(),
                destinationProvider: dest.code,
                currency: 'XOF',
                customerReference: `MOB-TRF-${Date.now()}`,
                idempotencyKey: this.idempotency.keyFor(attemptId)
            }));
            this.session.patchAnswers({
                productName: this.productName(),
                destinationName: dest.name || dest.code,
                // Préremplit les champs de l'étape SELECT_SOURCE_ACCOUNT : payment-2
                // décrit les champs, le client fournit les valeurs plutôt que de retaper
                // son numéro de compte.
                ...this.clientAccounts.gatewaySourceDefaults(this.sourceRail())
            });
            this.started.set(true);
            await this.driver.drive(screen, this.driveOptions);
        }
        catch (e) {
            await this.showToast(this.errors.normalize(e).message || 'Transfert impossible à démarrer');
            this.started.set(false);
        }
        finally {
            this.busy.set(false);
        }
    }
    /**
     * On ne renvoie que les valeurs de l'écran courant : le backend garde le
     * contexte du paiement, et réinjecter toutes les réponses risquerait d'écraser
     * le téléphone de l'émetteur par celui du destinataire.
     */
    async onGatewayFormSubmit(values) {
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
    async onSourceAccountChange(accountId) {
        const account = this.clientAccounts.byId(accountId);
        if (!account)
            return;
        const rail = account.rail.trim().toUpperCase();
        if (rail === this.sourceRail()) {
            this.clientAccounts.select(accountId);
            this.applySourceDefaults();
            return;
        }
        if (!(await this.confirmRailChange(account.name)))
            return;
        this.clientAccounts.select(accountId);
        await this.restartOnRail(rail);
    }
    async onConfirmOtp(otp) {
        await this.send('SUBMIT_OTP', { otp }, 'Code refusé');
    }
    async onDone() {
        this.driver.stopPolling();
        await this.router.navigateByUrl('/tabs/home');
    }
    async send(action, data, fallbackMessage) {
        const paymentId = this.session.paymentOrder()?.paymentOrderId;
        if (!paymentId)
            return;
        this.busy.set(true);
        try {
            await this.driver.submit(paymentId, action, data, this.driveOptions);
        }
        catch (e) {
            await this.showToast(this.errors.normalize(e).message || fallbackMessage);
            this.renderer?.clearPin();
        }
        finally {
            this.busy.set(false);
        }
    }
    /** Propose les valeurs du compte actif à l'étape émetteur, écran compris. */
    applySourceDefaults() {
        const defaults = this.clientAccounts.gatewaySourceDefaults(this.sourceRail());
        this.session.patchAnswers(defaults);
        this.renderer?.applyGatewayDefaults(defaults);
    }
    async confirmRailChange(accountName) {
        const alert = await this.alerts.create({
            header: this.i18n.t('Changer de compte à débiter'),
            message: this.i18n.t(`Débiter « ${accountName} » passe par un autre réseau : le transfert va repartir de la première étape, avec ce qui est déjà saisi.`),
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
    async restartOnRail(rail) {
        const carried = { ...this.session.answers() };
        this.driver.stopPolling();
        this.started.set(false);
        this.sourceRail.set(rail);
        const { attemptId } = this.idempotency.newAttempt();
        const journey = await this.catalog.journey(product_1.TRANSFER_PRODUCT_CODE, DISPLAY_STEPS, product_1.TRANSFER_FALLBACK_NAME);
        this.session.start(journey, attemptId);
        this.session.patchAnswers(carried);
        // La destination choisie ne bouge pas : seul le compte débité change.
        await this.start();
    }
    get driveOptions() {
        return {
            announceCreation: true,
            onOtpPrompt: () => this.renderer?.clearPin(),
            onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
        };
    }
    /** Le récapitulatif du code affiche un bénéficiaire : ici son wallet ou son mobile. */
    rememberBeneficiary(values) {
        const beneficiary = values['destPhone'] ?? values['destAccount'];
        if (typeof beneficiary === 'string' && beneficiary.trim()) {
            this.session.patchAnswers({ beneficiaryName: beneficiary.trim() });
        }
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
exports.TransferHomePage = TransferHomePage;
__decorate([
    (0, core_1.ViewChild)('renderer')
], TransferHomePage.prototype, "renderer", void 0);
exports.TransferHomePage = TransferHomePage = __decorate([
    (0, core_1.Component)({
        standalone: true,
        imports: [
            angular_1.IonicModule,
            cm_catalog_sections_component_1.CmCatalogSectionsComponent,
            p2_journey_renderer_component_1.P2JourneyRendererComponent,
            p2_loader_component_1.P2LoaderComponent,
            translate_pipe_1.TranslatePipe
        ],
        templateUrl: './transfer-home.page.html',
        styleUrls: ['./transfer-home.page.scss']
    })
], TransferHomePage);
