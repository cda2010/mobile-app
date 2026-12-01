import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { RELEVES_FALLBACK_NAME, RELEVES_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** E-relevés bancaires — consultation et téléchargement PDF (démo locale). */
export class RelevesPlugin extends CatalogPlugin {
  readonly id = 'releves';
  readonly name = 'E-relevés';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'releves',
        parent: 'root',
        loadComponent: () =>
          import('./pages/releves/releves.page').then((m) => m.RelevesPage)
      },
      {
        path: 'releves-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/releves-detail/releves-detail.page').then(
            (m) => m.RelevesDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'E-relevés',
        icon: 'document-text-outline',
        sub: 'Relevés mensuels',
        route: '/releves',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'releves-svc',
        label: 'E-relevés',
        icon: 'document-text-outline',
        pluginId: this.id,
        route: '/releves',
        order: 12,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Relevés bancaires'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'releves',
        label: 'Relevés',
        icon: 'document-text-outline',
        route: '/releves',
        tone: 'soft',
        order: 72
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: RELEVES_PRODUCT_CODE,
        aliases: ['STATEMENTS', 'E_STATEMENT'],
        label: RELEVES_FALLBACK_NAME,
        route: '/releves',
        icon: 'document-text-outline'
      }
    ];
  }
}
