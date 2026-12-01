import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { SPLIT_FALLBACK_NAME, SPLIT_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Partage de frais — répartir et suivre les paiements entre participants (démo locale). */
export class SplitPlugin extends CatalogPlugin {
  readonly id = 'split';
  readonly name = 'Partage de frais';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'split',
        parent: 'root',
        loadComponent: () =>
          import('./pages/split/split.page').then((m) => m.SplitPage)
      },
      {
        path: 'split-create',
        parent: 'root',
        loadComponent: () =>
          import('./pages/split-create/split-create.page').then(
            (m) => m.SplitCreatePage
          )
      },
      {
        path: 'split-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/split-detail/split-detail.page').then(
            (m) => m.SplitDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes partages',
        icon: 'people-outline',
        sub: 'Suivre les remboursements',
        route: '/split',
        order: 10
      },
      {
        id: 'create',
        label: 'Nouveau partage',
        icon: 'add-circle-outline',
        sub: 'Titre, montant, participants',
        route: '/split-create',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'split-svc',
        label: 'Partage de frais',
        icon: 'people-outline',
        pluginId: this.id,
        route: '/split',
        order: 13,
        enabled: true,
        showOnHome: false,
        group: 'Transferts',
        sub: 'Diviser une note'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'split',
        label: 'Partage de frais',
        icon: 'people-outline',
        route: '/split-create',
        tone: 'soft',
        order: 54
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: SPLIT_PRODUCT_CODE,
        aliases: ['SPLIT_BILL', 'PARTAGE'],
        label: SPLIT_FALLBACK_NAME,
        route: '/split',
        icon: 'people-outline'
      }
    ];
  }
}
