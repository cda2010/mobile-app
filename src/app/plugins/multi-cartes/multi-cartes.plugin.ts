import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  MULTI_CARTES_FALLBACK_NAME,
  MULTI_CARTES_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Gestion multi-cartes — gel, renouvellement, types (démo locale). */
export class MultiCartesPlugin extends CatalogPlugin {
  readonly id = 'multi-cartes';
  readonly name = 'Mes cartes';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'multi-cartes',
        parent: 'root',
        loadComponent: () =>
          import('./pages/multi-cartes/multi-cartes.page').then(
            (m) => m.MultiCartesPage
          )
      },
      {
        path: 'multi-cartes-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/multi-cartes-detail/multi-cartes-detail.page').then(
            (m) => m.MultiCartesDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes cartes',
        icon: 'card-outline',
        sub: 'Physiques et virtuelles',
        route: '/multi-cartes',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'multi-cartes-svc',
        label: 'Mes cartes',
        icon: 'card-outline',
        pluginId: this.id,
        route: '/multi-cartes',
        order: 17,
        enabled: true,
        showOnHome: true,
        group: 'Paiements',
        sub: 'Gestion multi-cartes'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'multi-cartes',
        label: 'Mes cartes',
        icon: 'card-outline',
        route: '/multi-cartes',
        tone: 'soft',
        order: 73
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: MULTI_CARTES_PRODUCT_CODE,
        aliases: ['CARDS', 'MULTI_CARD'],
        label: MULTI_CARTES_FALLBACK_NAME,
        route: '/multi-cartes',
        icon: 'card-outline'
      }
    ];
  }
}
