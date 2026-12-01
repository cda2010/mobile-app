"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const core_1 = require("@angular/core");
const http_1 = require("@angular/common/http");
const router_1 = require("@angular/router");
const rxjs_1 = require("rxjs");
const environment_1 = require("../../../environments/environment");
const secure_storage_service_1 = require("../storage/secure-storage.service");
const event_bus_service_1 = require("../event-bus/event-bus.service");
const plugin_types_1 = require("../plugin/plugin.types");
const TOKEN_KEY = 'access_token';
const USER_KEY = 'user_profile';
let AuthService = class AuthService {
    constructor() {
        this.storage = (0, core_1.inject)(secure_storage_service_1.SecureStorageService);
        this.events = (0, core_1.inject)(event_bus_service_1.EventBusService);
        this.router = (0, core_1.inject)(router_1.Router);
        this.http = (0, core_1.inject)(http_1.HttpClient);
        this.user = (0, core_1.signal)(null);
        this.ready = (0, core_1.signal)(false);
        this.gatewayReady = null;
    }
    async bootstrap() {
        if (environment_1.environment.useDevAuth) {
            const ok = await this.ensurePayment2Session();
            if (!ok && environment_1.environment.devAccessToken) {
                await this.storage.set(TOKEN_KEY, environment_1.environment.devAccessToken);
                this.user.set({
                    id: 'dev-user',
                    displayName: 'Léa Diarra',
                    permissions: [
                        'PAYMENT.TRANSFER.CREATE',
                        'PAYMENT.BILL.CREATE',
                        'PAYMENT.HISTORY.READ'
                    ]
                });
            }
            this.ready.set(true);
            return;
        }
        const token = await this.storage.get(TOKEN_KEY);
        const raw = await this.storage.get(USER_KEY);
        if (token && raw) {
            try {
                this.user.set(JSON.parse(raw));
            }
            catch {
                await this.logout();
            }
        }
        this.ready.set(true);
    }
    /**
     * Obtient un JWT payment-2 (login local). Idempotent — une seule tentative en parallèle.
     * @returns true si un token gateway valide a été stocké
     */
    async ensurePayment2Session() {
        if (!this.gatewayReady) {
            this.gatewayReady = this.loginPayment2().then((ok) => {
                if (!ok)
                    this.gatewayReady = null;
                return ok;
            });
        }
        return this.gatewayReady;
    }
    async loginPayment2() {
        const username = environment_1.environment.payment2Username;
        const password = environment_1.environment.payment2Password;
        if (!username || !password)
            return false;
        try {
            const res = await (0, rxjs_1.firstValueFrom)(this.http.post(`${environment_1.environment.apiBaseUrl}/auth/login`, {
                username,
                password
            }));
            if (!res?.accessToken)
                return false;
            await this.storage.set(TOKEN_KEY, res.accessToken);
            const profile = {
                id: res.user?.id || res.user?.username || 'p2-user',
                displayName: res.user?.fullName || res.user?.username || 'Utilisateur payment-2',
                permissions: [
                    'PAYMENT.TRANSFER.CREATE',
                    'PAYMENT.BILL.CREATE',
                    'PAYMENT.HISTORY.READ',
                    ...(res.user?.roles || [])
                ]
            };
            await this.storage.set(USER_KEY, JSON.stringify(profile));
            this.user.set(profile);
            return true;
        }
        catch {
            return false;
        }
    }
    async getAccessToken() {
        return this.storage.get(TOKEN_KEY);
    }
    isAuthenticated() {
        return !!this.user();
    }
    hasPermission(permission) {
        return this.user()?.permissions.includes(permission) ?? false;
    }
    /** OIDC réel à brancher (Keycloak). Dev: session locale / JWT payment-2. */
    async login(displayName = 'Utilisateur démo') {
        if (environment_1.environment.useDevAuth) {
            const ok = await this.ensurePayment2Session();
            if (ok) {
                this.events.publish({ type: plugin_types_1.APP_EVENTS.USER_LOGGED_IN, payload: this.user() });
                await this.router.navigateByUrl('/tabs/home');
                return;
            }
        }
        const profile = {
            id: crypto.randomUUID(),
            displayName,
            permissions: ['PAYMENT.TRANSFER.CREATE', 'PAYMENT.BILL.CREATE', 'PAYMENT.HISTORY.READ']
        };
        const token = environment_1.environment.useDevAuth ? environment_1.environment.devAccessToken : `dev.${profile.id}`;
        await this.storage.set(TOKEN_KEY, token);
        await this.storage.set(USER_KEY, JSON.stringify(profile));
        this.user.set(profile);
        this.events.publish({ type: plugin_types_1.APP_EVENTS.USER_LOGGED_IN, payload: profile });
        await this.router.navigateByUrl('/tabs/home');
    }
    async logout() {
        this.gatewayReady = null;
        await this.storage.remove(TOKEN_KEY);
        await this.storage.remove(USER_KEY);
        this.user.set(null);
        this.events.publish({ type: plugin_types_1.APP_EVENTS.USER_LOGGED_OUT });
        await this.router.navigateByUrl('/login');
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], AuthService);
