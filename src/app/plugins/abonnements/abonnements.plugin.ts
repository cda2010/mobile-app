import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { ABONNEMENTS_FALLBACK_NAME, ABONNEMENTS_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Abonnements & prélèvements — gestion des mandats récurrents (démo locale). */
export class AbonnementsPlugin extends CatalogPlugin {
  readonly id = 'abonnements';
  readonly name = 'Abonnements & prélèvements';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'abonnements',
        parent: 'root',
        loadComponent: () =>
          import('./pages/abonnements/abonnements.page').then((m) => m.AbonnementsPage)
      },
      {
        path: 'abonnements-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/abonnements-detail/abonnements-detail.page').then(
            (m) => m.AbonnementsDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes abonnements',
        icon: 'repeat-outline',
        sub: 'Prélèvements récurrents',
        route: '/abonnements',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'abonnements-svc',
        label: 'Abonnements',
        icon: 'repeat-outline',
        pluginId: this.id,
        route: '/abonnements',
        order: 26,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Prélèvements et mandats'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'abonnements',
        label: 'Abonnements',
        icon: 'repeat-outline',
        route: '/abonnements',
        tone: 'soft',
        order: 56
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: ABONNEMENTS_PRODUCT_CODE,
        aliases: ['SUBSCRIPTIONS', 'MANDATES', 'PRELEVEMENTS'],
        label: ABONNEMENTS_FALLBACK_NAME,
        route: '/abonnements',
        icon: 'repeat-outline'
      }
    ];
  }
}
