"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Payment2ApiClient = void 0;
const core_1 = require("@angular/core");
const http_1 = require("@angular/common/http");
const rxjs_1 = require("rxjs");
const environment_1 = require("../../../environments/environment");
const auth_service_1 = require("../auth/auth.service");
const idempotency_service_1 = require("../idempotency/idempotency.service");
/**
 * Client unique Paiement 2 — les plugins ne créent pas leur propre HttpClient métier.
 * Appelle uniquement l'API Paiement 2 (jamais les connecteurs externes).
 */
let Payment2ApiClient = class Payment2ApiClient {
    constructor() {
        this.http = (0, core_1.inject)(http_1.HttpClient);
        this.auth = (0, core_1.inject)(auth_service_1.AuthService);
        this.idempotency = (0, core_1.inject)(idempotency_service_1.IdempotencyService);
        this.gateway = environment_1.environment.gatewayBaseUrl;
        this.api = environment_1.environment.apiBaseUrl;
    }
    /** Config plugins distante (fallback local si API absente). */
    getMobileConfig() {
        return this.get(`${this.api}/mobile/config`).pipe((0, rxjs_1.catchError)(() => (0, rxjs_1.of)({
            plugins: [
                { id: 'transfer', enabled: true, version: '1.0.0', menu: { label: 'Transfert', icon: 'swap-horizontal', route: '/tabs/transfer' } },
                { id: 'bill-payment', enabled: true, version: '1.0.0', menu: { label: 'Factures', icon: 'receipt', route: '/tabs/bills' } },
                { id: 'cash-withdrawal', enabled: true, version: '1.0.0', menu: { label: 'Retrait', icon: 'cash', route: '/retrait' } },
                { id: 'wallet-bank', enabled: true, version: '1.0.0', menu: { label: 'Wallet banque', icon: 'swap-horizontal' } },
                { id: 'airtime', enabled: true, version: '1.0.0', menu: { label: 'Crédit', icon: 'phone-portrait' } },
                { id: 'qr', enabled: true, version: '1.0.0', menu: { label: 'QR', icon: 'qr-code' } },
                { id: 'card', enabled: true, version: '1.0.0', menu: { label: 'Carte', icon: 'card' } },
                { id: 'cheque', enabled: true, version: '1.0.0', menu: { label: 'Chéquier', icon: 'document-text' } },
                { id: 'savings', enabled: true, version: '1.0.0', menu: { label: 'Épargne', icon: 'leaf' } },
                { id: 'account', enabled: true, version: '1.0.0', menu: { label: 'Compte', icon: 'person' } },
                { id: 'auth', enabled: true, version: '1.0.0', menu: { label: 'Auth', icon: 'lock-closed' } },
                { id: 'history', enabled: true, version: '1.0.0', menu: { label: 'Historique', icon: 'receipt' } },
                { id: 'insurance', enabled: true, version: '1.0.0', menu: { label: 'Assurance', icon: 'shield-checkmark' } }
            ]
        })));
    }
    /**
     * Parcours produit. L'endpoint n'existe pas encore côté payment-2 : seul le
     * paiement de facture a un repli local, les autres produits décrivent leurs
     * étapes eux-mêmes et se laissent piloter par les écrans gateway.
     */
    getJourney(productCode, journeyCode) {
        const q = journeyCode ? `?journeyCode=${encodeURIComponent(journeyCode)}` : '';
        return this.get(`${this.api}/products/${encodeURIComponent(productCode)}/journey${q}`).pipe((0, rxjs_1.catchError)((err) => journeyCode === 'BILL_PAY' || productCode === 'BILL_PAYMENT'
            ? (0, rxjs_1.of)(this.fallbackBillJourney())
            : (0, rxjs_1.throwError)(() => err)));
    }
    /**
     * Produits publiés du catalogue — `GET /admin/catalog-services/published`.
     * Le préfixe `admin` est celui de payment-2, mais la route est ouverte à tout
     * appelant authentifié : c'est le seul listing produit disponible.
     */
    listPublishedProducts() {
        return this.get(`${this.api}/admin/catalog-services/published`).pipe((0, rxjs_1.catchError)(() => (0, rxjs_1.of)([])));
    }
    /** Casting de la version publiée — porte le `journeyCode` réel du produit. */
    getProductCasting(productCode) {
        return this.get(`${this.api}/admin/catalog-services/published/${encodeURIComponent(productCode)}/casting`).pipe((0, rxjs_1.catchError)(() => (0, rxjs_1.of)(null)));
    }
    /** Catalogue facturiers — Product Gateway (page filtrable). */
    listBillers(params) {
        const qs = new URLSearchParams();
        if (params?.category)
            qs.set('category', params.category);
        if (params?.q)
            qs.set('q', params.q);
        qs.set('page', String(params?.page ?? 0));
        qs.set('size', String(params?.size ?? 30));
        const query = qs.toString();
        return this.get(`${this.gateway}/billers?${query}`).pipe((0, rxjs_1.catchError)(() => (0, rxjs_1.of)({ items: [], page: 0, size: params?.size ?? 30, total: 0, hasMore: false })));
    }
    listBillerCategories() {
        return this.get(`${this.gateway}/biller-categories`).pipe((0, rxjs_1.catchError)(() => (0, rxjs_1.of)([])));
    }
    /**
     * Catalogue produit matérialisé (displayKind + items).
     * Fallback vide si API absente — le plugin peut recomposer localement.
     */
    getProductCatalog(productCode, params) {
        const qs = new URLSearchParams();
        qs.set('channel', params?.channel ?? 'MOBILE');
        if (params?.category)
            qs.set('category', params.category);
        if (params?.q)
            qs.set('q', params.q);
        qs.set('page', String(params?.page ?? 0));
        qs.set('size', String(params?.size ?? 30));
        if (params?.hydrate === false)
            qs.set('hydrate', 'false');
        return this.get(`${this.gateway}/products/${encodeURIComponent(productCode)}/catalog?${qs}`).pipe((0, rxjs_1.catchError)(() => (0, rxjs_1.of)({
            version: 0,
            productCode,
            journeyCode: null,
            channel: params?.channel ?? 'MOBILE',
            sections: []
        })));
    }
    listBillerProducts(billerKey) {
        return this.get(`${this.gateway}/billers/${encodeURIComponent(billerKey)}/products`).pipe((0, rxjs_1.catchError)(() => (0, rxjs_1.of)([])));
    }
    /** Démarre BILL_PAYMENT via gateway (écran dynamique). */
    startBillPayment(body) {
        const payload = {
            ...body,
            currency: body.currency || 'XOF',
            channel: body.channel || 'MOBILE',
            accessChannel: body.accessChannel || 'MOBILE',
            idempotencyKey: body.idempotencyKey || this.idempotency.keyFor(crypto.randomUUID())
        };
        return this.post(`${this.gateway}/bill-payment`, payload);
    }
    /**
     * Démarre n'importe quel produit catalogue — `POST /gateway/products/{code}`.
     *
     * Côté payment-2 les alias par produit (`/account-transfer`, `/rtgs`…) ne font
     * que déléguer ici : passer par le chemin générique évite de figer un code
     * produit dans une URL du client.
     */
    startProduct(productCode, body = {}) {
        const payload = {
            ...body,
            currency: body.currency || 'XOF',
            channel: body.channel || 'MOBILE',
            accessChannel: body.accessChannel || 'MOBILE',
            idempotencyKey: body.idempotencyKey || this.idempotency.keyFor(crypto.randomUUID())
        };
        return this.post(`${this.gateway}/products/${encodeURIComponent(productCode)}`, payload);
    }
    /** Destinations de transfert (rails émetteurs / récepteurs + bornes de montant). */
    listTransferDestinations() {
        return this.get(`${this.gateway}/transfer-destinations`).pipe((0, rxjs_1.catchError)(() => (0, rxjs_1.of)([])));
    }
    getGatewayPayment(paymentId) {
        return this.get(`${this.gateway}/payments/${encodeURIComponent(paymentId)}`);
    }
    submitGatewayAction(paymentId, action, data = {}) {
        return this.post(`${this.gateway}/payments/${encodeURIComponent(paymentId)}/actions`, { action, data });
    }
    /** Historique gateway — `payment_transaction`. */
    listTransactions(params) {
        const qs = new URLSearchParams();
        qs.set('page', String(params?.page ?? 0));
        qs.set('size', String(params?.size ?? 50));
        if (params?.customerReference)
            qs.set('customerReference', params.customerReference);
        if (params?.status)
            qs.set('status', params.status);
        if (params?.serviceType)
            qs.set('serviceType', params.serviceType);
        if (params?.product)
            qs.set('product', params.product);
        if (params?.provider)
            qs.set('provider', params.provider);
        if (params?.q)
            qs.set('q', params.q);
        return this.get(`${this.gateway}/transactions?${qs.toString()}`);
    }
    /**
     * Circuit d'approbation d'un paiement — `GET /api/v1/approvals/by-payment/{paymentId}`.
     * Hors gateway : l'endpoint vit sur l'API v1. Renvoie `null` si le paiement n'a
     * aucune instance d'approbation (404 `APPROVAL_NOT_FOUND`).
     */
    getApprovalDetail(paymentId) {
        return this.get(`${this.api}/approvals/by-payment/${encodeURIComponent(paymentId)}`).pipe((0, rxjs_1.catchError)((err) => (err?.status === 404 ? (0, rxjs_1.of)(null) : (0, rxjs_1.throwError)(() => err))));
    }
    fallbackBillJourney() {
        return {
            productCode: 'BILL_PAYMENT',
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
    }
    async authHeaders(extra) {
        if (environment_1.environment.useDevAuth) {
            await this.auth.ensurePayment2Session();
        }
        let headers = new http_1.HttpHeaders({ 'Content-Type': 'application/json', 'X-Access-Channel': 'MOBILE' });
        const token = await this.auth.getAccessToken();
        if (token) {
            headers = headers.set('Authorization', `Bearer ${token}`);
        }
        if (extra) {
            for (const [k, v] of Object.entries(extra)) {
                headers = headers.set(k, v);
            }
        }
        return headers;
    }
    get(url) {
        return new rxjs_1.Observable((subscriber) => {
            this.authHeaders().then((headers) => {
                this.http.get(url, { headers }).subscribe(subscriber);
            });
        });
    }
    post(url, body, extraHeaders) {
        return new rxjs_1.Observable((subscriber) => {
            this.authHeaders(extraHeaders).then((headers) => {
                this.http.post(url, body, { headers }).subscribe(subscriber);
            });
        });
    }
};
exports.Payment2ApiClient = Payment2ApiClient;
exports.Payment2ApiClient = Payment2ApiClient = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], Payment2ApiClient);
