"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.I18nService = void 0;
const core_1 = require("@angular/core");
const secure_storage_service_1 = require("../storage/secure-storage.service");
const messages_1 = require("./messages");
const STORAGE_KEY = 'locale';
/** Remplace les jetons `{{name}}` par la valeur fournie, sinon laisse le jeton. */
function interpolate(text, params) {
    return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name) => name in params ? String(params[name]) : match);
}
let I18nService = class I18nService {
    constructor() {
        this.storage = (0, core_1.inject)(secure_storage_service_1.SecureStorageService);
        this.appRef = (0, core_1.inject)(core_1.ApplicationRef);
        this.locale = (0, core_1.signal)('fr');
        /** Dictionnaires runtime = core + bundles plugins enregistrés. */
        this.dict = {
            fr: { ...messages_1.MESSAGES.fr },
            en: { ...messages_1.MESSAGES.en }
        };
    }
    async bootstrap() {
        const saved = await this.storage.get(STORAGE_KEY);
        if (saved === 'fr' || saved === 'en') {
            this.locale.set(saved);
        }
    }
    /**
     * Fusionne un bundle (plugin ou shell). Les clés du bundle écrasent les existantes.
     * Appelé au bootstrap pour chaque plugin activé.
     */
    registerMessages(bundle) {
        if (!bundle)
            return;
        for (const loc of ['fr', 'en']) {
            const part = bundle[loc];
            if (!part)
                continue;
            Object.assign(this.dict[loc], part);
        }
    }
    t(key, params) {
        const loc = this.locale();
        const raw = loc === 'fr'
            ? this.dict.fr[key] ?? key
            : this.dict.en[key] ?? this.dict.fr[key] ?? key;
        return params ? interpolate(raw, params) : raw;
    }
    async setLocale(locale) {
        this.locale.set(locale);
        await this.storage.set(STORAGE_KEY, locale);
        // Rafraîchit immédiatement tous les `| t` (pipes impurs) dans l’app.
        this.appRef.tick();
    }
    async toggle() {
        await this.setLocale(this.locale() === 'fr' ? 'en' : 'fr');
    }
};
exports.I18nService = I18nService;
exports.I18nService = I18nService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], I18nService);
