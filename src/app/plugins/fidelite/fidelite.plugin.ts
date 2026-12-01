import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { FIDELITE_FALLBACK_NAME, FIDELITE_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Programme de fidélité — points et paliers lus dans payment-fidelite. */
export class FidelitePlugin extends CatalogPlugin {
  readonly id = 'fidelite';
  readonly name = 'Programme de fidélité';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'fidelite',
        parent: 'root',
        loadComponent: () =>
          import('./pages/fidelite/fidelite.page').then((m) => m.FidelitePage)
      },
      {
        path: 'fidelite-rewards',
        parent: 'root',
        loadComponent: () =>
          import('./pages/fidelite-rewards/fidelite-rewards.page').then(
            (m) => m.FideliteRewardsPage
          )
      },
      {
        path: 'fidelite-history',
        parent: 'root',
        loadComponent: () =>
          import('./pages/fidelite-history/fidelite-history.page').then(
            (m) => m.FideliteHistoryPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Programme de fidélité',
        icon: 'ribbon-outline',
        sub: 'Points et niveaux',
        route: '/fidelite',
        order: 10
      },
      {
        id: 'rewards',
        label: 'Récompenses',
        icon: 'gift-outline',
        sub: 'Échanger des points',
        route: '/fidelite-rewards',
        order: 20
      },
      {
        id: 'history',
        label: 'Historique',
        icon: 'time-outline',
        sub: 'Gains et échanges',
        route: '/fidelite-history',
        order: 30
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'fidelite-svc',
        label: 'Fidélité',
        icon: 'ribbon-outline',
        pluginId: this.id,
        route: '/fidelite',
        order: 30,
        enabled: true,
        showOnHome: true,
        group: 'Avantages',
        sub: 'Points et récompenses'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'fidelite',
        label: 'Fidélité',
        icon: 'ribbon-outline',
        route: '/fidelite',
        tone: 'soft',
        order: 60
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: FIDELITE_PRODUCT_CODE,
        aliases: ['FIDELITE', 'PROGRAMME_FIDELITE', 'REWARDS'],
        label: FIDELITE_FALLBACK_NAME,
        route: '/fidelite',
        icon: 'ribbon-outline'
      }
    ];
  }
}
