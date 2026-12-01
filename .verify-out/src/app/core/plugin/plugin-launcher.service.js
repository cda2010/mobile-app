"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PluginLauncherService = void 0;
exports.targetFromCapability = targetFromCapability;
const core_1 = require("@angular/core");
const router_1 = require("@angular/router");
const capability_registry_service_1 = require("./capability-registry.service");
const plugin_manager_service_1 = require("./plugin-manager.service");
/**
 * Ouvre l'écran d'un plugin sans que l'appelant connaisse sa route.
 *
 * Le shell et les autres plugins ne doivent plus écrire `/tabs/transfer` ou
 * `/link-account` : ils passent un code produit (`LINK`, `ACCOUNT_TRANSFER`)
 * ou un id de plugin, et ce service consulte le registre de capabilities.
 */
let PluginLauncherService = class PluginLauncherService {
    constructor() {
        this.router = (0, core_1.inject)(router_1.Router);
        this.capabilities = (0, core_1.inject)(capability_registry_service_1.CapabilityRegistryService);
        this.plugins = (0, core_1.inject)(plugin_manager_service_1.PluginManagerService);
    }
    /**
     * Ouvre le plugin qui sert ce produit catalogue.
     * @returns false si aucun plugin chargé ne déclare de route pour ce code.
     */
    async openByProduct(productCode, extras = {}) {
        return this.go(this.targetForProduct(productCode, extras.queryParams));
    }
    /**
     * Ouvre un plugin par son id (`transfer`, `account-link`…).
     * Cherche d'abord une capability avec route, puis une entrée Services.
     */
    async openByPlugin(pluginId, extras = {}) {
        return this.go(this.targetForPlugin(pluginId, extras.queryParams));
    }
    /** Navigation brute quand la route est déjà connue (rejeu historique…). */
    async open(route, queryParams) {
        const trimmed = route?.trim();
        if (!trimmed) {
            return false;
        }
        return this.go({
            route: trimmed,
            queryParams: queryParams ?? undefined
        });
    }
    /** Résolution seule — utile aux tests et aux écrans qui veulent prévisualiser. */
    targetForProduct(productCode, queryParams) {
        return targetFromCapability(this.capabilities.resolve(productCode), queryParams);
    }
    targetForPlugin(pluginId, queryParams) {
        const wanted = (pluginId || '').trim();
        if (!wanted) {
            return null;
        }
        const fromCapability = this.capabilities
            .all()
            .find((c) => c.pluginId === wanted && c.route?.trim());
        if (fromCapability) {
            return targetFromCapability(fromCapability, queryParams);
        }
        const services = [
            ...this.plugins.shellServices(),
            ...this.plugins.serviceGroups().flatMap((g) => g.items)
        ];
        const service = services.find((s) => s.pluginId === wanted && s.route?.trim());
        if (!service?.route) {
            return null;
        }
        return {
            route: service.route.trim(),
            pluginId: wanted,
            queryParams: queryParams ?? service.queryParams
        };
    }
    async go(target) {
        if (!target) {
            return false;
        }
        await this.router.navigate([target.route], {
            queryParams: target.queryParams ?? null
        });
        return true;
    }
};
exports.PluginLauncherService = PluginLauncherService;
exports.PluginLauncherService = PluginLauncherService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], PluginLauncherService);
/** Extrait la route d'une capability — pure, testable hors Angular. */
function targetFromCapability(capability, queryParams) {
    if (!capability) {
        return null;
    }
    const route = capability.route?.trim();
    if (!route) {
        return null;
    }
    return {
        route,
        pluginId: capability.pluginId,
        queryParams
    };
}
