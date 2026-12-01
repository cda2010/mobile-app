"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductCatalogService = void 0;
const core_1 = require("@angular/core");
const rxjs_1 = require("rxjs");
const payment2_api_client_1 = require("../api/payment2-api.client");
/**
 * Résout un produit du catalogue payment-2.
 *
 * Un plugin produit ne décrit plus le produit qu'il sert : il en donne le code et
 * lit ici le nom, la description et le `journeyCode` publiés. Seules les étapes
 * d'affichage lui restent — les écrans métier, eux, viennent du gateway.
 */
let ProductCatalogService = class ProductCatalogService {
    constructor() {
        this.api = (0, core_1.inject)(payment2_api_client_1.Payment2ApiClient);
        /** Le catalogue ne bouge pas entre deux écrans : une résolution par session. */
        this.cache = new Map();
        /** Partagé par toutes les résolutions : un seul listing pour l'app. */
        this.published = null;
    }
    async resolve(productCode) {
        const code = productCode.trim().toUpperCase();
        let pending = this.cache.get(code);
        if (!pending) {
            pending = this.fetch(code);
            this.cache.set(code, pending);
        }
        const resolved = await pending;
        if (!resolved) {
            // Catalogue injoignable : ne pas figer l'échec pour toute la session.
            this.cache.delete(code);
            this.published = null;
        }
        return resolved;
    }
    /**
     * Parcours d'affichage d'un produit : `steps` décrit les écrans que le plugin
     * sait rendre, le reste vient du catalogue. `fallbackName` — le libellé que le
     * plugin porte — ne sert que si le catalogue ne répond pas.
     */
    async journey(productCode, steps, fallbackName) {
        const product = await this.resolve(productCode);
        return {
            productCode: product?.code || productCode,
            name: product?.name || fallbackName,
            journeyCode: product?.journeyCode || productCode,
            version: product?.version ?? 1,
            steps
        };
    }
    /**
     * Rail émetteur retenu pour un produit : celui souhaité s'il figure au
     * casting, sinon celui que le casting marque par défaut. Sans casting
     * joignable, le souhait est respecté — c'est le backend qui tranchera.
     */
    async resolveSourceRail(productCode, wanted) {
        const product = await this.resolve(productCode);
        const rails = product?.sourceRails ?? [];
        const asked = (wanted || '').trim().toUpperCase();
        if (asked && (!rails.length || rails.includes(asked))) {
            return asked;
        }
        return product?.defaultSourceRail ?? rails[0];
    }
    async fetch(code) {
        if (!this.published) {
            this.published = (0, rxjs_1.firstValueFrom)(this.api.listPublishedProducts());
        }
        const [products, casting] = await Promise.all([
            this.published,
            (0, rxjs_1.firstValueFrom)(this.api.getProductCasting(code))
        ]);
        const product = products.find((p) => (p.code || '').trim().toUpperCase() === code);
        if (!product && !casting) {
            return null;
        }
        const version = Number.parseFloat(casting?.version || product?.currentVersion || '');
        const sources = (casting?.participants || []).filter((p) => String(p?.role || '').toUpperCase() === 'SOURCE' && !!p?.providerCode);
        return {
            code: product?.code || casting?.productCode || code,
            name: (product?.name || '').trim(),
            description: (product?.description || '').trim() || undefined,
            // Sans casting, le code produit fait office de `journeyCode` : c'est ce que
            // payment-2 accepte en entrée, et le gateway renvoie le vrai dans `meta`.
            journeyCode: (casting?.journeyCode || '').trim() || code,
            version: Number.isFinite(version) ? version : 1,
            sourceRails: sources.map((p) => String(p.providerCode).trim().toUpperCase()),
            defaultSourceRail: sources.find((p) => p.default)?.providerCode?.trim().toUpperCase()
        };
    }
};
exports.ProductCatalogService = ProductCatalogService;
exports.ProductCatalogService = ProductCatalogService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], ProductCatalogService);
