import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  SCHEDULED_PAYMENT_FALLBACK_NAME,
  SCHEDULED_PAYMENT_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/**
 * Mes paiements programmés — liste / détail / pause / reprise / suppression.
 * La création passe par le CTA RESULT (deep-link create), pas par le menu.
 */
export class PaiementsProgrammesPlugin extends CatalogPlugin {
  readonly id = 'paiements-programmes';
  readonly name = 'Mes paiements programmés';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'paiements-programmes',
        parent: 'root',
        loadComponent: () =>
          import('./pages/paiements-programmes/paiements-programmes.page').then(
            (m) => m.PaiementsProgrammesPage
          )
      },
      {
        path: 'paiements-programmes-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/paiements-programmes-detail/paiements-programmes-detail.page').then(
            (m) => m.PaiementsProgrammesDetailPage
          )
      },
      {
        path: 'paiements-programmes-create',
        parent: 'root',
        loadComponent: () =>
          import('./pages/paiements-programmes-create/paiements-programmes-create.page').then(
            (m) => m.PaiementsProgrammesCreatePage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes paiements programmés',
        icon: 'calendar-outline',
        sub: 'Mandats récurrents',
        route: '/paiements-programmes',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'paiements-programmes-svc',
        label: 'Paiements programmés',
        icon: 'calendar-outline',
        pluginId: this.id,
        route: '/paiements-programmes',
        order: 28,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Mandats récurrents'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'paiements-programmes',
        label: 'Programmés',
        icon: 'calendar-outline',
        route: '/paiements-programmes',
        tone: 'soft',
        order: 58
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: SCHEDULED_PAYMENT_PRODUCT_CODE,
        aliases: ['SCHEDULED_PAYMENTS', 'STANDING_ORDERS'],
        label: SCHEDULED_PAYMENT_FALLBACK_NAME,
        route: '/paiements-programmes',
        icon: 'calendar-outline'
      }
    ];
  }
}
