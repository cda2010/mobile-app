"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinkAccountPage = void 0;
const core_1 = require("@angular/core");
const router_1 = require("@angular/router");
const angular_1 = require("@ionic/angular");
const rxjs_1 = require("rxjs");
const payment2_api_client_1 = require("../../../../core/api/payment2-api.client");
const client_accounts_service_1 = require("../../../../core/accounts/client-accounts.service");
const auth_service_1 = require("../../../../core/auth/auth.service");
const product_catalog_service_1 = require("../../../../core/catalog/product-catalog.service");
const error_normalizer_service_1 = require("../../../../core/error/error-normalizer.service");
const i18n_service_1 = require("../../../../core/i18n/i18n.service");
const translate_pipe_1 = require("../../../../core/i18n/translate.pipe");
const idempotency_service_1 = require("../../../../core/idempotency/idempotency.service");
const gateway_screen_driver_service_1 = require("../../../../core/journey/gateway-screen-driver.service");
const journey_session_service_1 = require("../../../../core/journey/journey-session.service");
const p2_journey_renderer_component_1 = require("../../../../shared/components/p2-journey-renderer.component");
const p2_loader_component_1 = require("../../../../shared/components/p2-loader.component");
const product_1 = require("../../product");
/**
 * Emplacements d'affichage, pas des étapes métier : le produit en compte sept
 * côté payment-2, toutes servies en `IntegrationScreen` que le renderer place
 * dans l'une de ces trois surfaces.
 */
const DISPLAY_STEPS = [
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
let LinkAccountPage = class LinkAccountPage {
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
        this.router = (0, core_1.inject)(router_1.Router);
        this.session = (0, core_1.inject)(journey_session_service_1.JourneySessionService);
        this.loading = (0, core_1.signal)(true);
        this.busy = (0, core_1.signal)(false);
        /** Vrai dès que le parcours existe côté payment-2. */
        this.started = (0, core_1.signal)(false);
        /** Nom publié par le catalogue — repli plugin hors ligne. */
        this.productName = (0, core_1.signal)(product_1.LINK_FALLBACK_NAME);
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
            await this.start();
        }
        catch (e) {
            await this.showToast(this.errors.normalize(e).message);
        }
        finally {
            this.loading.set(false);
        }
    }
    ngOnDestroy() {
        this.driver.stopPolling();
        this.session.reset();
    }
    /** Crée le parcours puis laisse la passerelle dérouler ses écrans. */
    async start() {
        this.busy.set(true);
        try {
            const { attemptId } = this.idempotency.newAttempt();
            const journey = await this.catalog.journey(product_1.LINK_PRODUCT_CODE, DISPLAY_STEPS, product_1.LINK_FALLBACK_NAME);
            this.productName.set(journey.name);
            this.session.start(journey, attemptId);
            const screen = await (0, rxjs_1.firstValueFrom)(this.api.startProduct(product_1.LINK_PRODUCT_CODE, {
                customerReference: `MOB-LINK-${Date.now()}`,
                idempotencyKey: this.idempotency.keyFor(attemptId)
            }));
            this.session.patchAnswers({ productName: this.productName() });
            this.started.set(true);
            await this.driver.drive(screen, this.driveOptions);
        }
        catch (e) {
            await this.showToast(this.errors.normalize(e).message || 'Rattachement impossible à démarrer');
            this.started.set(false);
        }
        finally {
            this.busy.set(false);
        }
    }
    async onGatewayFormSubmit(values) {
        this.session.patchAnswers(values);
        await this.send('SUBMIT_FORM', values, 'Validation échouée');
    }
    async onConfirmOtp(otp) {
        await this.send('SUBMIT_OTP', { otp }, 'Code refusé');
    }
    /**
     * Le compte n'est ajouté que si la passerelle a confirmé la liaison : un
     * parcours abandonné ou refusé ne doit rien laisser dans la liste.
     */
    async onDone() {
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
    linkedAccount() {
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
    get driveOptions() {
        return {
            announceCreation: true,
            onOtpPrompt: () => this.renderer?.clearPin(),
            onTooDeep: () => void this.showToast('Parcours trop long — réessayez')
        };
    }
    async showToast(message, color = 'danger') {
        const t = await this.toast.create({
            message: this.i18n.t(message),
            duration: 3200,
            color
        });
        await t.present();
    }
};
exports.LinkAccountPage = LinkAccountPage;
__decorate([
    (0, core_1.ViewChild)('renderer')
], LinkAccountPage.prototype, "renderer", void 0);
exports.LinkAccountPage = LinkAccountPage = __decorate([
    (0, core_1.Component)({
        standalone: true,
        imports: [angular_1.IonicModule, p2_journey_renderer_component_1.P2JourneyRendererComponent, p2_loader_component_1.P2LoaderComponent, translate_pipe_1.TranslatePipe],
        template: `
    @if (!hideHeader) {
      <ion-header class="ion-no-border" [class.chrome-minimal]="minimalChrome">
        <ion-toolbar>
          <ion-buttons slot="start">
            <ion-back-button defaultHref="/tabs/home" text="" />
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
], LinkAccountPage);
function text(value) {
    return typeof value === 'string' ? value.trim() : '';
}
/** `ORANGE_MONEY` → `Orange Money` : le catalogue sert des codes de rail. */
function railName(rail) {
    return rail
        .split(/[_\s]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(' ');
}
/** Même forme que les comptes de la liste : les quatre derniers chiffres. */
function maskPhone(phone) {
    const digits = phone.replace(/\D/g, '');
    return digits.length > 4 ? `••• ${digits.slice(-4)}` : phone;
}
