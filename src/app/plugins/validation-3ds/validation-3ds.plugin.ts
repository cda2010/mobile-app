import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  VALIDATION_3DS_FALLBACK_NAME,
  VALIDATION_3DS_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Validation 3DS — approbation / refus des paiements en attente (démo locale). */
export class Validation3dsPlugin extends CatalogPlugin {
  readonly id = 'validation-3ds';
  readonly name = 'Validation paiements';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'validation-3ds',
        parent: 'root',
        loadComponent: () =>
          import('./pages/validation-3ds/validation-3ds.page').then(
            (m) => m.Validation3dsPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'pending',
        label: 'Validation paiements',
        icon: 'shield-checkmark-outline',
        sub: 'Approbations 3DS',
        route: '/validation-3ds',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'validation-3ds-svc',
        label: 'Validation paiements',
        icon: 'shield-checkmark-outline',
        pluginId: this.id,
        route: '/validation-3ds',
        order: 18,
        enabled: true,
        showOnHome: true,
        group: 'Paiements',
        sub: 'Approbation 3DS'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'validation-3ds',
        label: 'Validation 3DS',
        icon: 'shield-checkmark-outline',
        route: '/validation-3ds',
        tone: 'soft',
        order: 74
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: VALIDATION_3DS_PRODUCT_CODE,
        aliases: ['3DS', 'PAYMENT_APPROVAL', 'SCA'],
        label: VALIDATION_3DS_FALLBACK_NAME,
        route: '/validation-3ds',
        icon: 'shield-checkmark-outline'
      }
    ];
  }
}
