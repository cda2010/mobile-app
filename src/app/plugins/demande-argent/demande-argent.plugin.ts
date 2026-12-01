import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  DEMANDE_ARGENT_FALLBACK_NAME,
  DEMANDE_ARGENT_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Demande d’argent — créer et suivre des demandes de paiement (démo locale). */
export class DemandeArgentPlugin extends CatalogPlugin {
  readonly id = 'demande-argent';
  readonly name = 'Demander de l’argent';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'demande-argent',
        parent: 'root',
        loadComponent: () =>
          import('./pages/demande-argent/demande-argent.page').then(
            (m) => m.DemandeArgentPage
          )
      },
      {
        path: 'demande-argent-create',
        parent: 'root',
        loadComponent: () =>
          import('./pages/demande-argent-create/demande-argent-create.page').then(
            (m) => m.DemandeArgentCreatePage
          )
      },
      {
        path: 'demande-argent-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/demande-argent-detail/demande-argent-detail.page').then(
            (m) => m.DemandeArgentDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes demandes',
        icon: 'cash-outline',
        sub: 'Suivre vos demandes',
        route: '/demande-argent',
        order: 10
      },
      {
        id: 'create',
        label: 'Nouvelle demande',
        icon: 'add-circle-outline',
        sub: 'Montant et motif',
        route: '/demande-argent-create',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'demande-argent-svc',
        label: 'Demander de l’argent',
        icon: 'cash-outline',
        pluginId: this.id,
        route: '/demande-argent',
        order: 12,
        enabled: true,
        showOnHome: true,
        group: 'Transferts',
        sub: 'Recevoir un paiement'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'demande-argent',
        label: 'Demander de l’argent',
        icon: 'cash-outline',
        route: '/demande-argent-create',
        tone: 'soft',
        order: 52
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: DEMANDE_ARGENT_PRODUCT_CODE,
        aliases: ['REQUEST_MONEY', 'PAY_ME'],
        label: DEMANDE_ARGENT_FALLBACK_NAME,
        route: '/demande-argent',
        icon: 'cash-outline'
      }
    ];
  }
}
