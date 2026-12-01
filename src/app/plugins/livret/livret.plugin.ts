import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { LIVRET_FALLBACK_NAME, LIVRET_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Livret d’épargne — solde, taux et simulateur d’intérêts (démo). */
export class LivretPlugin extends CatalogPlugin {
  readonly id = 'livret';
  readonly name = 'Livret & intérêts';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'livret',
        parent: 'root',
        loadComponent: () =>
          import('./pages/livret/livret.page').then((m) => m.LivretPage)
      },
      {
        path: 'livret-simulate',
        parent: 'root',
        loadComponent: () =>
          import('./pages/livret-simulate/livret-simulate.page').then(
            (m) => m.LivretSimulatePage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'livret',
        label: 'Livret & intérêts',
        icon: 'trending-up-outline',
        sub: 'Solde et taux',
        route: '/livret',
        order: 10
      },
      {
        id: 'simulate',
        label: 'Simulateur',
        icon: 'calculator-outline',
        sub: 'Estimer les intérêts',
        route: '/livret-simulate',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'livret-svc',
        label: 'Livret & intérêts',
        icon: 'trending-up-outline',
        pluginId: this.id,
        route: '/livret',
        order: 15,
        enabled: true,
        showOnHome: false,
        group: 'Épargne',
        sub: 'Taux et intérêts cumulés'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'livret',
        label: 'Livret',
        icon: 'trending-up-outline',
        route: '/livret',
        tone: 'soft',
        order: 88
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: LIVRET_PRODUCT_CODE,
        aliases: ['INTEREST', 'SAVINGS_BOOK'],
        label: LIVRET_FALLBACK_NAME,
        route: '/livret',
        icon: 'trending-up-outline'
      }
    ];
  }
}
