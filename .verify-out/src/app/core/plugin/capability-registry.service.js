"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CapabilityRegistryService = void 0;
const core_1 = require("@angular/core");
/**
 * Index des produits payment-2 servis par les plugins chargés.
 *
 * Sans lui, le core doit deviner quel écran joue un code produit — c'est ce que
 * faisaient les tests en dur sur `ACCOUNT_TRANSFER` ou `BILL_PAYMENT`. Chaque
 * plugin déclare ses produits via `capabilities()`, et le core ne manipule plus
 * qu'un code opaque.
 */
let CapabilityRegistryService = class CapabilityRegistryService {
    constructor() {
        /** Indexé par code produit **et** par alias : plusieurs clés, une entrée. */
        this.byCode = new Map();
        this.all = (0, core_1.signal)([]);
    }
    /** Appelé au bootstrap, pour chaque plugin retenu. */
    register(pluginId, capabilities) {
        for (const capability of capabilities) {
            const entry = { ...capability, pluginId };
            for (const code of [capability.id, ...(capability.aliases ?? [])]) {
                const key = normalize(code);
                // Premier plugin chargé gagne : l'ordre d'enregistrement fait autorité.
                if (key && !this.byCode.has(key)) {
                    this.byCode.set(key, entry);
                }
            }
        }
        this.all.set([...new Set(this.byCode.values())]);
    }
    resolve(productCode) {
        return this.byCode.get(normalize(productCode));
    }
    /** Filtres d'historique demandés par les plugins chargés. */
    historyFilters() {
        const filters = [];
        for (const capability of this.all()) {
            const label = capability.historyFilter?.label?.trim();
            if (label) {
                filters.push({ pluginId: capability.pluginId, productCode: capability.id, label });
            }
        }
        return filters;
    }
    /**
     * Actions à proposer dans la liste des comptes, dans l'ordre demandé.
     *
     * Une capability sans route est ignorée : le shell n'aurait nulle part où
     * envoyer le client.
     */
    accountActions() {
        const actions = [];
        for (const capability of this.all()) {
            const label = capability.accountAction?.label?.trim();
            const route = capability.route?.trim();
            if (label && route) {
                actions.push({
                    pluginId: capability.pluginId,
                    productCode: capability.id,
                    label,
                    icon: capability.accountAction?.icon || 'add-outline',
                    route,
                    order: capability.accountAction?.order ?? 0
                });
            }
        }
        return actions.sort((a, b) => a.order - b.order);
    }
    /** Un rebootstrap (changement de droits, relogin) repart d'un index vide. */
    reset() {
        this.byCode.clear();
        this.all.set([]);
    }
};
exports.CapabilityRegistryService = CapabilityRegistryService;
exports.CapabilityRegistryService = CapabilityRegistryService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], CapabilityRegistryService);
function normalize(code) {
    return (code || '').trim().toUpperCase();
}
