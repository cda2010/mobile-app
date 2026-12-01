import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { COFFRE_FALLBACK_NAME, COFFRE_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Coffre — épargne personnelle par objectif (liste, création, dépôt / retrait). */
export class CoffrePlugin extends CatalogPlugin {
  readonly id = 'coffre';
  readonly name = 'Coffre';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'coffre',
        parent: 'root',
        loadComponent: () =>
          import('./pages/coffre/coffre.page').then((m) => m.CoffrePage)
      },
      {
        path: 'coffre-create',
        parent: 'root',
        loadComponent: () =>
          import('./pages/coffre-create/coffre-create.page').then((m) => m.CoffreCreatePage)
      },
      {
        path: 'coffre-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/coffre-detail/coffre-detail.page').then((m) => m.CoffreDetailPage)
      },
      {
        path: 'coffre-pay',
        parent: 'root',
        loadComponent: () =>
          import('./pages/coffre-pay/coffre-pay.page').then((m) => m.CoffrePayPage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes coffres',
        icon: 'lock-closed-outline',
        sub: 'Objectifs et soldes',
        route: '/coffre',
        order: 10
      },
      {
        id: 'create',
        label: 'Créer un coffre',
        icon: 'add-circle-outline',
        sub: 'Nom, objectif, montant cible',
        route: '/coffre-create',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'coffre-svc',
        label: 'Coffre',
        icon: 'lock-closed-outline',
        pluginId: this.id,
        route: '/coffre',
        order: 12,
        enabled: true,
        showOnHome: false,
        group: 'Épargne',
        sub: 'Épargne bloquée'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'coffre',
        label: 'Coffre',
        icon: 'lock-closed-outline',
        route: '/coffre',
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
        id: COFFRE_PRODUCT_CODE,
        aliases: ['VAULT', 'SAFE'],
        label: COFFRE_FALLBACK_NAME,
        route: '/coffre',
        icon: 'lock-closed-outline'
      }
    ];
  }
}
