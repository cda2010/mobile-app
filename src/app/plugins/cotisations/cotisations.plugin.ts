import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { COTISATIONS_FALLBACK_NAME, COTISATIONS_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Cotisations & associations — suivi et règlement des cotisations (démo locale). */
export class CotisationsPlugin extends CatalogPlugin {
  readonly id = 'cotisations';
  readonly name = 'Cotisations & associations';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'cotisations',
        parent: 'root',
        loadComponent: () =>
          import('./pages/cotisations/cotisations.page').then((m) => m.CotisationsPage)
      },
      {
        path: 'cotisations-create',
        parent: 'root',
        loadComponent: () =>
          import('./pages/cotisations-create/cotisations-create.page').then(
            (m) => m.CotisationsCreatePage
          )
      },
      {
        path: 'cotisations-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/cotisations-detail/cotisations-detail.page').then(
            (m) => m.CotisationsDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes associations',
        icon: 'people-circle-outline',
        sub: 'Cotisations et statut',
        route: '/cotisations',
        order: 10
      },
      {
        id: 'create',
        label: 'Créer une association',
        icon: 'add-circle-outline',
        sub: 'Nom et montant de cotisation',
        route: '/cotisations-create',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'cotisations-svc',
        label: 'Cotisations',
        icon: 'people-circle-outline',
        pluginId: this.id,
        route: '/cotisations',
        order: 16,
        enabled: true,
        showOnHome: false,
        group: 'Épargne',
        sub: 'Associations et cotisations'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'cotisations',
        label: 'Cotisations',
        icon: 'people-circle-outline',
        route: '/cotisations',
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
        id: COTISATIONS_PRODUCT_CODE,
        aliases: ['ASSOCIATION', 'DUES', 'COTISATION'],
        label: COTISATIONS_FALLBACK_NAME,
        route: '/cotisations',
        icon: 'people-circle-outline'
      }
    ];
  }
}
