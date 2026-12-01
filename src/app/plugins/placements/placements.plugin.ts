import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { PLACEMENTS_FALLBACK_NAME, PLACEMENTS_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Placements — catalogue OPCVM et souscription (démo locale). */
export class PlacementsPlugin extends CatalogPlugin {
  readonly id = 'placements';
  readonly name = 'Placements';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'placements',
        parent: 'root',
        loadComponent: () =>
          import('./pages/placements/placements.page').then((m) => m.PlacementsPage)
      },
      {
        path: 'placements-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/placements-detail/placements-detail.page').then(
            (m) => m.PlacementsDetailPage
          )
      },
      {
        path: 'placements-subscribe',
        parent: 'root',
        loadComponent: () =>
          import('./pages/placements-subscribe/placements-subscribe.page').then(
            (m) => m.PlacementsSubscribePage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'catalog',
        label: 'Placements',
        icon: 'pie-chart-outline',
        sub: 'Catalogue OPCVM',
        route: '/placements',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'placements-svc',
        label: 'Placements',
        icon: 'pie-chart-outline',
        pluginId: this.id,
        route: '/placements',
        order: 15,
        enabled: true,
        showOnHome: true,
        group: 'Épargne',
        sub: 'OPCVM et fonds'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'placements',
        label: 'Placements',
        icon: 'pie-chart-outline',
        route: '/placements',
        tone: 'soft',
        order: 87
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: PLACEMENTS_PRODUCT_CODE,
        aliases: ['INVESTMENTS', 'OPCVM', 'FUNDS'],
        label: PLACEMENTS_FALLBACK_NAME,
        route: '/placements',
        icon: 'pie-chart-outline'
      }
    ];
  }
}
