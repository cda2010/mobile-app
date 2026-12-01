import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { AGENCES_GAB_FALLBACK_NAME, AGENCES_GAB_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Localisation agences & GAB — recherche par ville, détail, itinéraire (démo). */
export class AgencesGabPlugin extends CatalogPlugin {
  readonly id = 'agences-gab';
  readonly name = 'Agences & GAB';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'agences-gab',
        parent: 'root',
        loadComponent: () =>
          import('./pages/agences-gab/agences-gab.page').then((m) => m.AgencesGabPage)
      },
      {
        path: 'agences-gab-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/agences-gab-detail/agences-gab-detail.page').then(
            (m) => m.AgencesGabDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Agences & GAB',
        icon: 'location-outline',
        sub: 'Agences et distributeurs',
        route: '/agences-gab',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'agences-gab-svc',
        label: 'Agences & GAB',
        icon: 'location-outline',
        pluginId: this.id,
        route: '/agences-gab',
        order: 11,
        enabled: true,
        showOnHome: true,
        group: 'Compte',
        sub: 'Trouver une agence ou un GAB'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'agences-gab',
        label: 'Agences',
        icon: 'location-outline',
        route: '/agences-gab',
        tone: 'soft',
        order: 70
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: AGENCES_GAB_PRODUCT_CODE,
        aliases: ['BRANCH_FINDER', 'ATM_FINDER', 'LOCATOR'],
        label: AGENCES_GAB_FALLBACK_NAME,
        route: '/agences-gab',
        icon: 'location-outline'
      }
    ];
  }
}
