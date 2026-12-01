import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  PHARMACIES_GARDE_FALLBACK_NAME,
  PHARMACIES_GARDE_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Pharmacies de garde — recherche ville/quartier, détail, appel et itinéraire. */
export class PharmaciesGardePlugin extends CatalogPlugin {
  readonly id = 'pharmacies-garde';
  readonly name = 'Pharmacies de garde';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'pharmacies-garde',
        parent: 'root',
        loadComponent: () =>
          import('./pages/pharmacies-garde/pharmacies-garde.page').then(
            (m) => m.PharmaciesGardePage
          )
      },
      {
        path: 'pharmacies-garde-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/pharmacies-garde-detail/pharmacies-garde-detail.page').then(
            (m) => m.PharmaciesGardeDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Pharmacies de garde',
        icon: 'medkit-outline',
        sub: 'Ouvertes cette nuit',
        route: '/pharmacies-garde',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'pharmacies-garde-svc',
        label: 'Pharmacies de garde',
        icon: 'medkit-outline',
        pluginId: this.id,
        route: '/pharmacies-garde',
        order: 12,
        enabled: true,
        showOnHome: true,
        group: 'Services',
        sub: 'Trouver une pharmacie ouverte'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'pharmacies-garde',
        label: 'Pharmacie',
        icon: 'medkit-outline',
        route: '/pharmacies-garde',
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
        id: PHARMACIES_GARDE_PRODUCT_CODE,
        aliases: ['PHARMACY', 'PHARMACIE_GARDE', 'ON_DUTY_PHARMACY'],
        label: PHARMACIES_GARDE_FALLBACK_NAME,
        route: '/pharmacies-garde',
        icon: 'medkit-outline'
      }
    ];
  }
}
