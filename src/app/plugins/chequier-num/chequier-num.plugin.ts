import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { CHEQUIER_NUM_FALLBACK_NAME, CHEQUIER_NUM_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Chéquier numérique — liste, demande de carnet et opposition (démo locale). */
export class ChequierNumPlugin extends CatalogPlugin {
  readonly id = 'chequier-num';
  readonly name = 'Chéquier numérique';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'chequier-num',
        parent: 'root',
        loadComponent: () =>
          import('./pages/chequier-num/chequier-num.page').then((m) => m.ChequierNumPage)
      },
      {
        path: 'chequier-num-request',
        parent: 'root',
        loadComponent: () =>
          import('./pages/chequier-num-request/chequier-num-request.page').then(
            (m) => m.ChequierNumRequestPage
          )
      },
      {
        path: 'chequier-num-oppose',
        parent: 'root',
        loadComponent: () =>
          import('./pages/chequier-num-oppose/chequier-num-oppose.page').then(
            (m) => m.ChequierNumOpposePage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Chéquier numérique',
        icon: 'create-outline',
        sub: 'Mes chèques',
        route: '/chequier-num',
        order: 10
      },
      {
        id: 'request',
        label: 'Demander un carnet',
        icon: 'add-circle-outline',
        sub: 'Nouveau chéquier',
        route: '/chequier-num-request',
        order: 20
      },
      {
        id: 'oppose',
        label: 'Opposer un chèque',
        icon: 'ban-outline',
        sub: 'Opposition',
        route: '/chequier-num-oppose',
        order: 30
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'chequier-num-svc',
        label: 'Chéquier numérique',
        icon: 'create-outline',
        pluginId: this.id,
        route: '/chequier-num',
        order: 22,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Chèques numériques'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'chequier-num',
        label: 'Chèques',
        icon: 'create-outline',
        route: '/chequier-num',
        tone: 'soft',
        order: 92
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: CHEQUIER_NUM_PRODUCT_CODE,
        aliases: ['DIGITAL_CHEQUE', 'CHEQUEBOOK'],
        label: CHEQUIER_NUM_FALLBACK_NAME,
        route: '/chequier-num',
        icon: 'create-outline'
      }
    ];
  }
}
