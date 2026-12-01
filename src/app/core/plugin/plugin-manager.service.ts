import { Injectable, Type, inject, signal } from '@angular/core';
import { Route } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ClientAccountsService } from '../accounts/client-accounts.service';
import { Payment2ApiClient } from '../api/payment2-api.client';
import { AuthService } from '../auth/auth.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { authGuard } from '../auth/auth.guard';
import {
  APP_EVENTS,
  MobilePlugin,
  PluginContext,
  PluginHomeWidgetEntry,
  PluginMenuItem,
  PluginProfileEntry,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry,
  PluginTabEntry
} from '@coris/plugin-sdk';

/** Widget d’accueil exposé au Shell après bootstrap plugins. */
export type ShellHomeWidget = {
  id: string;
  order: number;
  component: Type<unknown>;
};
import type {
  ShellProfileEntry,
  ShellService,
  ShellServiceGroup
} from '../../shell/services/shell-service.model';
import type { QuickActionDef } from '../coris-data/quick-actions';
import { FlowRegistryService } from '../money-flow/flow-registry.service';
import type { MoneyFlowRegistration } from '../money-flow/types';
import { InfoListRegistryService } from '../info-list/info-list-registry.service';
import { I18nService } from '../i18n/i18n.service';
import { SHELL_TABS } from '../../shell/chrome/shell-tabs';
import { CapabilityRegistryService } from './capability-registry.service';

export type PluginRouteBuckets = {
  root: Route[];
  tabs: Route[];
};

@Injectable({ providedIn: 'root' })
export class PluginManagerService {
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly accounts = inject(ClientAccountsService);
  private readonly events = inject(EventBusService);
  private readonly flows = inject(FlowRegistryService);
  private readonly infoLists = inject(InfoListRegistryService);
  private readonly i18n = inject(I18nService);
  private readonly capabilities = inject(CapabilityRegistryService);

  /** Plugin id → code service du profil d'offre (si présent, filtre l'activation). */
  private readonly pluginOfferService: Record<string, string> = {
    transfer: 'ACCOUNT_TRANSFER',
    'bill-payment': 'BILL_PAYMENT',
    'cash-withdrawal': 'CASH_OUT',
    'depot-mobile': 'CASH_IN',
    'wallet-bank': 'ACCOUNT_TRANSFER'
  };

  private readonly registry = new Map<string, MobilePlugin>();
  readonly menuItems = signal<PluginMenuItem[]>([]);
  readonly shellServices = signal<ShellService[]>([]);
  readonly serviceGroups = signal<ShellServiceGroup[]>([]);
  readonly profileEntries = signal<ShellProfileEntry[]>([]);
  readonly quickActions = signal<QuickActionDef[]>([]);
  /** Barre d’onglets (shell chrome + plugins). */
  readonly tabs = signal<PluginTabEntry[]>([]);
  /** Widgets embarqués sur l’accueil (sous la grille services). */
  readonly homeWidgets = signal<ShellHomeWidget[]>([]);
  readonly loadedIds = signal<string[]>([]);
  /** Dernières routes plugins (après bootstrap). */
  readonly routeBuckets = signal<PluginRouteBuckets>({ root: [], tabs: [] });

  register(plugin: MobilePlugin): void {
    this.registry.set(plugin.id, plugin);
  }

  get(id: string): MobilePlugin | undefined {
    return this.registry.get(id);
  }

  getAll(): MobilePlugin[] {
    return Array.from(this.registry.values());
  }

  async bootstrap(): Promise<PluginRouteBuckets> {
    const config = await firstValueFrom(this.api.getMobileConfig());
    const remote = new Map(config.plugins.map((p) => [p.id, p]));

    const context: PluginContext = {
      apiBaseUrl: environment.apiBaseUrl,
      gatewayBaseUrl: environment.gatewayBaseUrl,
      publish: (event) => this.events.publish(event),
      hasPermission: (p) => this.auth.hasPermission(p)
    };

    const rootRoutes: Route[] = [];
    const tabRoutes: Route[] = [];
    const menu: PluginMenuItem[] = [];
    const homeServices: ShellService[] = [];
    const catalog: ShellService[] = [];
    const profile: ShellProfileEntry[] = [];
    const quick: QuickActionDef[] = [];
    const tabEntries: PluginTabEntry[] = [...SHELL_TABS];
    const widgets: ShellHomeWidget[] = [];
    const loaded: string[] = [];
    this.capabilities.reset();

    for (const plugin of this.registry.values()) {
      const cfg = remote.get(plugin.id);
      if (cfg && !cfg.enabled) {
        continue;
      }
      const offerSvc = this.pluginOfferService[plugin.id];
      if (offerSvc && !this.accounts.allowsService(offerSvc)) {
        continue;
      }
      // Avant login (PIN), `user()` est null : on charge quand même routes + catalogue ;
      // le rebootstrap post-login resserre ensuite selon les droits JWT.
      const required = plugin.permissions();
      if (
        required.length &&
        this.auth.user() &&
        !required.every((p) => this.auth.hasPermission(p))
      ) {
        continue;
      }
      await plugin.initialize(context);
      this.i18n.registerMessages(plugin.messages?.());
      // Produits servis par ce plugin : c'est ce que le core interroge ensuite
      // pour router un code produit sans le connaître.
      this.capabilities.register(plugin.id, plugin.capabilities?.() ?? []);
      for (const r of plugin.routes()) {
        const ng = this.toAngularRoute(r);
        if (r.parent === 'tabs') tabRoutes.push(ng);
        else rootRoutes.push(ng);
      }

      const isTool = (plugin.kind ?? 'feature') === 'tool';

      // Tools : routes / i18n / capabilities seulement — pas de catalogue UI.
      if (!isTool) {
        menu.push(...plugin.menu());

        for (const s of plugin.services?.() ?? this.menuAsServices(plugin)) {
          if (s.enabled === false) continue;
          if (s.permission && this.auth.user() && !this.auth.hasPermission(s.permission)) {
            continue;
          }
          const shell = this.toShellService(s);
          const onHome = s.showOnHome ?? !s.group;
          if (onHome) homeServices.push(shell);
          if (s.group) catalog.push(shell);
        }

        for (const e of plugin.profileEntries?.() ?? []) {
          if (e.permission && this.auth.user() && !this.auth.hasPermission(e.permission)) {
            continue;
          }
          profile.push(this.toProfileEntry(e));
        }

        for (const q of plugin.quickActions?.() ?? []) {
          if (q.permission && this.auth.user() && !this.auth.hasPermission(q.permission)) {
            continue;
          }
          quick.push(this.toQuickAction(q));
        }

        for (const t of plugin.tabs?.() ?? []) {
          if (t.permission && this.auth.user() && !this.auth.hasPermission(t.permission)) {
            continue;
          }
          tabEntries.push(t);
        }

        for (const w of plugin.homeWidgets?.() ?? []) {
          if (w.enabled === false) continue;
          if (w.permission && this.auth.user() && !this.auth.hasPermission(w.permission)) {
            continue;
          }
          widgets.push(this.toHomeWidget(w));
        }
      }

      for (const f of plugin.flows?.() ?? []) {
        this.flows.register(f as MoneyFlowRegistration);
      }

      for (const list of plugin.infoLists?.() ?? []) {
        this.infoLists.register(list);
      }

      loaded.push(plugin.id);
      this.events.publish({
        type: APP_EVENTS.PLUGIN_LOADED,
        payload: { id: plugin.id, version: plugin.version, kind: plugin.kind ?? 'feature' }
      });
    }

    this.menuItems.set(menu);
    this.shellServices.set(homeServices.sort((a, b) => a.order - b.order));
    this.serviceGroups.set(this.groupServices(catalog));
    this.profileEntries.set(profile.sort((a, b) => a.order - b.order));
    this.quickActions.set(
      quick
        .slice()
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
        .map(({ order: _o, ...rest }) => rest)
    );
    this.tabs.set(this.mergeTabs(tabEntries));
    this.homeWidgets.set(widgets.sort((a, b) => a.order - b.order));
    this.loadedIds.set(loaded);
    const buckets = { root: rootRoutes, tabs: tabRoutes };
    this.routeBuckets.set(buckets);
    return buckets;
  }

  private toAngularRoute(r: PluginRoute): Route {
    const route: Route = {
      path: r.path,
      loadComponent: r.loadComponent,
      children: r.children
    };
    if (r.auth !== false) {
      route.canActivate = [authGuard];
    }
    return route;
  }

  private mergeTabs(entries: PluginTabEntry[]): PluginTabEntry[] {
    const byId = new Map<string, PluginTabEntry>();
    for (const t of entries.slice().sort((a, b) => a.order - b.order)) {
      byId.set(t.id, t);
    }
    return [...byId.values()].sort((a, b) => a.order - b.order);
  }

  private groupServices(items: ShellService[]): ShellServiceGroup[] {
    const order = [
      'Transferts',
      'Transfert International',
      'Paiements',
      'Banque',
      'Épargne',
      'Mobilité',
      'Compte'
    ];
    const map = new Map<string, ShellService[]>();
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
    return titles.map((title) => ({ title, items: map.get(title)! }));
  }

  private menuAsServices(plugin: MobilePlugin): PluginServiceEntry[] {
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

  private toShellService(s: PluginServiceEntry): ShellService {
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

  private toProfileEntry(e: PluginProfileEntry): ShellProfileEntry {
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

  private toHomeWidget(w: PluginHomeWidgetEntry): ShellHomeWidget {
    return {
      id: w.id,
      order: w.order,
      component: w.component
    };
  }

  private toQuickAction(q: PluginQuickActionEntry): QuickActionDef & { order?: number } {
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
}
