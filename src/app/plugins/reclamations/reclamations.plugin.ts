import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { RECLAMATIONS_FALLBACK_NAME, RECLAMATIONS_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Réclamations formelles — tickets et suivi (démo locale). */
export class ReclamationsPlugin extends CatalogPlugin {
  readonly id = 'reclamations';
  readonly name = 'Réclamations';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'reclamations',
        parent: 'root',
        loadComponent: () =>
          import('./pages/reclamations/reclamations.page').then((m) => m.ReclamationsPage)
      },
      {
        path: 'reclamations-create',
        parent: 'root',
        loadComponent: () =>
          import('./pages/reclamations-create/reclamations-create.page').then(
            (m) => m.ReclamationsCreatePage
          )
      },
      {
        path: 'reclamations-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/reclamations-detail/reclamations-detail.page').then(
            (m) => m.ReclamationsDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Réclamations',
        icon: 'alert-circle-outline',
        sub: 'Mes dossiers',
        route: '/reclamations',
        order: 10
      },
      {
        id: 'create',
        label: 'Nouvelle réclamation',
        icon: 'add-circle-outline',
        sub: 'Déposer un dossier',
        route: '/reclamations-create',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'reclamations-svc',
        label: 'Réclamations',
        icon: 'alert-circle-outline',
        pluginId: this.id,
        route: '/reclamations',
        order: 20,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Dossiers formels'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'reclamations',
        label: 'Réclamations',
        icon: 'alert-circle-outline',
        route: '/reclamations',
        tone: 'soft',
        order: 93
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: RECLAMATIONS_PRODUCT_CODE,
        aliases: ['COMPLAINTS', 'CLAIMS'],
        label: RECLAMATIONS_FALLBACK_NAME,
        route: '/reclamations',
        icon: 'alert-circle-outline'
      }
    ];
  }
}
