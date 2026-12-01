"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PluginManagerService = void 0;
const core_1 = require("@angular/core");
const rxjs_1 = require("rxjs");
const environment_1 = require("../../../environments/environment");
const payment2_api_client_1 = require("../api/payment2-api.client");
const auth_service_1 = require("../auth/auth.service");
const event_bus_service_1 = require("../event-bus/event-bus.service");
const auth_guard_1 = require("../auth/auth.guard");
const plugin_sdk_1 = require("@coris/plugin-sdk");
const flow_registry_service_1 = require("../money-flow/flow-registry.service");
const info_list_registry_service_1 = require("../info-list/info-list-registry.service");
const i18n_service_1 = require("../i18n/i18n.service");
const shell_tabs_1 = require("../../shell/chrome/shell-tabs");
const capability_registry_service_1 = require("./capability-registry.service");
let PluginManagerService = class PluginManagerService {
    constructor() {
        this.api = (0, core_1.inject)(payment2_api_client_1.Payment2ApiClient);
        this.auth = (0, core_1.inject)(auth_service_1.AuthService);
        this.events = (0, core_1.inject)(event_bus_service_1.EventBusService);
        this.flows = (0, core_1.inject)(flow_registry_service_1.FlowRegistryService);
        this.infoLists = (0, core_1.inject)(info_list_registry_service_1.InfoListRegistryService);
        this.i18n = (0, core_1.inject)(i18n_service_1.I18nService);
        this.capabilities = (0, core_1.inject)(capability_registry_service_1.CapabilityRegistryService);
        this.registry = new Map();
        this.menuItems = (0, core_1.signal)([]);
        this.shellServices = (0, core_1.signal)([]);
        this.serviceGroups = (0, core_1.signal)([]);
        this.profileEntries = (0, core_1.signal)([]);
        this.quickActions = (0, core_1.signal)([]);
        /** Barre d’onglets (shell chrome + plugins). */
        this.tabs = (0, core_1.signal)([]);
        this.loadedIds = (0, core_1.signal)([]);
        /** Dernières routes plugins (après bootstrap). */
        this.routeBuckets = (0, core_1.signal)({ root: [], tabs: [] });
    }
    register(plugin) {
        this.registry.set(plugin.id, plugin);
    }
    get(id) {
        return this.registry.get(id);
    }
    getAll() {
        return Array.from(this.registry.values());
    }
    async bootstrap() {
        const config = await (0, rxjs_1.firstValueFrom)(this.api.getMobileConfig());
        const remote = new Map(config.plugins.map((p) => [p.id, p]));
        const context = {
            apiBaseUrl: environment_1.environment.apiBaseUrl,
            gatewayBaseUrl: environment_1.environment.gatewayBaseUrl,
            publish: (event) => this.events.publish(event),
            hasPermission: (p) => this.auth.hasPermission(p)
        };
        const rootRoutes = [];
        const tabRoutes = [];
        const menu = [];
        const homeServices = [];
        const catalog = [];
        const profile = [];
        const quick = [];
        const tabEntries = [...shell_tabs_1.SHELL_TABS];
        const loaded = [];
        this.capabilities.reset();
        for (const plugin of this.registry.values()) {
            const cfg = remote.get(plugin.id);
            if (cfg && !cfg.enabled) {
                continue;
            }
            const required = plugin.permissions();
            if (required.length && !required.every((p) => this.auth.hasPermission(p))) {
                continue;
            }
            await plugin.initialize(context);
            this.i18n.registerMessages(plugin.messages?.());
            // Produits servis par ce plugin : c'est ce que le core interroge ensuite
            // pour router un code produit sans le connaître.
            this.capabilities.register(plugin.id, plugin.capabilities?.() ?? []);
            for (const r of plugin.routes()) {
                const ng = this.toAngularRoute(r);
                if (r.parent === 'tabs')
                    tabRoutes.push(ng);
                else
                    rootRoutes.push(ng);
            }
            const isTool = (plugin.kind ?? 'feature') === 'tool';
            // Tools : routes / i18n / capabilities seulement — pas de catalogue UI.
            if (!isTool) {
                menu.push(...plugin.menu());
                for (const s of plugin.services?.() ?? this.menuAsServices(plugin)) {
                    if (s.enabled === false)
                        continue;
                    if (s.permission && !this.auth.hasPermission(s.permission))
                        continue;
                    const shell = this.toShellService(s);
                    const onHome = s.showOnHome ?? !s.group;
                    if (onHome)
                        homeServices.push(shell);
                    if (s.group)
                        catalog.push(shell);
                }
                for (const e of plugin.profileEntries?.() ?? []) {
                    if (e.permission && !this.auth.hasPermission(e.permission))
                        continue;
                    profile.push(this.toProfileEntry(e));
                }
                for (const q of plugin.quickActions?.() ?? []) {
                    if (q.permission && !this.auth.hasPermission(q.permission))
                        continue;
                    quick.push(this.toQuickAction(q));
                }
                for (const t of plugin.tabs?.() ?? []) {
                    if (t.permission && !this.auth.hasPermission(t.permission))
                        continue;
                    tabEntries.push(t);
                }
            }
            for (const f of plugin.flows?.() ?? []) {
                this.flows.register(f);
            }
            for (const list of plugin.infoLists?.() ?? []) {
                this.infoLists.register(list);
            }
            loaded.push(plugin.id);
            this.events.publish({
                type: plugin_sdk_1.APP_EVENTS.PLUGIN_LOADED,
                payload: { id: plugin.id, version: plugin.version, kind: plugin.kind ?? 'feature' }
            });
        }
        this.menuItems.set(menu);
        this.shellServices.set(homeServices.sort((a, b) => a.order - b.order));
        this.serviceGroups.set(this.groupServices(catalog));
        this.profileEntries.set(profile.sort((a, b) => a.order - b.order));
        this.quickActions.set(quick
            .slice()
            .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
            .map(({ order: _o, ...rest }) => rest));
        this.tabs.set(this.mergeTabs(tabEntries));
        this.loadedIds.set(loaded);
        const buckets = { root: rootRoutes, tabs: tabRoutes };
        this.routeBuckets.set(buckets);
        return buckets;
    }
    toAngularRoute(r) {
        const route = {
            path: r.path,
            loadComponent: r.loadComponent,
            children: r.children
        };
        if (r.auth !== false) {
            route.canActivate = [auth_guard_1.authGuard];
        }
        return route;
    }
    mergeTabs(entries) {
        const byId = new Map();
        for (const t of entries.slice().sort((a, b) => a.order - b.order)) {
            byId.set(t.id, t);
        }
        return [...byId.values()].sort((a, b) => a.order - b.order);
    }
    groupServices(items) {
        const order = ['Transferts', 'Paiements', 'Banque', 'Épargne', 'Mobilité', 'Compte'];
        const map = new Map();
        for (const s of items.slice().sort((a, b) => a.order - b.order)) {
            const g = s.group || 'Autres';
            const list = map.get(g) || [];
            list.push(s);
            map.set(g, list);
        }
        const titles = [
            ...order.filter((t) => map.has(t)),
            ...[...map.keys()].filter((t) => !order.includes(t))
        ];
        return titles.map((title) => ({ title, items: map.get(title) }));
    }
    menuAsServices(plugin) {
        return plugin.menu().map((m, i) => ({
            id: `${plugin.id}-${i}`,
            label: m.label,
            icon: m.icon,
            pluginId: plugin.id,
            route: m.route,
            order: (i + 1) * 10,
            enabled: true,
            permission: m.permission,
            showOnHome: true
        }));
    }
    toShellService(s) {
        return {
            id: s.id,
            label: s.label,
            icon: s.icon,
            pluginId: s.pluginId,
            route: s.route,
            queryParams: s.queryParams,
            order: s.order,
            enabled: s.enabled,
            group: s.group,
            sub: s.sub
        };
    }
    toProfileEntry(e) {
        return {
            id: e.id,
            label: e.label,
            icon: e.icon,
            order: e.order,
            route: e.route,
            queryParams: e.queryParams,
            value: e.value,
            logout: e.logout
        };
    }
    toQuickAction(q) {
        return {
            id: q.id,
            label: q.label,
            icon: q.icon,
            tone: q.tone,
            route: q.route,
            queryParams: q.queryParams,
            locked: q.locked,
            order: q.order
        };
    }
};
exports.PluginManagerService = PluginManagerService;
exports.PluginManagerService = PluginManagerService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], PluginManagerService);
