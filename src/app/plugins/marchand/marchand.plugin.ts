import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { MARCHAND_FALLBACK_NAME, MARCHAND_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Espace marchand — QR caisse, encaissements (démo locale). */
export class MarchandPlugin extends CatalogPlugin {
  readonly id = 'marchand';
  readonly name = 'Espace marchand';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'marchand',
        parent: 'root',
        loadComponent: () =>
          import('./pages/marchand/marchand.page').then((m) => m.MarchandPage)
      },
      {
        path: 'marchand-history',
        parent: 'root',
        loadComponent: () =>
          import('./pages/marchand-history/marchand-history.page').then(
            (m) => m.MarchandHistoryPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Espace marchand',
        icon: 'storefront-outline',
        sub: 'QR et encaissements',
        route: '/marchand',
        order: 10
      },
      {
        id: 'history',
        label: 'Historique',
        icon: 'time-outline',
        sub: 'Encaissements reçus',
        route: '/marchand-history',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'marchand-svc',
        label: 'Espace marchand',
        icon: 'storefront-outline',
        pluginId: this.id,
        route: '/marchand',
        order: 15,
        enabled: true,
        showOnHome: true,
        group: 'Paiements',
        sub: 'QR caisse'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'marchand',
        label: 'Marchand',
        icon: 'storefront-outline',
        route: '/marchand',
        tone: 'soft',
        order: 74
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: MARCHAND_PRODUCT_CODE,
        aliases: ['MERCHANT', 'TILL', 'QR_MERCHANT'],
        label: MARCHAND_FALLBACK_NAME,
        route: '/marchand',
        icon: 'storefront-outline'
      }
    ];
  }
}
