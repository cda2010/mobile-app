import { CatalogPlugin } from '../_shared/catalog-plugin';
import {
  PluginCapability,
  PluginMenuItem,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';
import { MESSAGES } from './i18n';
import { RTGS_FALLBACK_NAME, RTGS_PRODUCT_CODE } from './product';

/**
 * Transfert RTGS — produit payment-2 `RTGS`, groupe « Transfert International ».
 */
export class RtgsPlugin extends CatalogPlugin {
  readonly id = 'rtgs';
  readonly name = 'RTGS';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'rtgs',
        parent: 'tabs',
        loadComponent: () =>
          import('./pages/rtgs-home/rtgs-home.page').then((m) => m.RtgsHomePage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        label: 'Transfert RTGS',
        icon: 'globe-outline',
        route: '/tabs/rtgs',
        permission: 'PAYMENT.TRANSFER.CREATE'
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'rtgs',
        label: 'RTGS',
        icon: 'globe-outline',
        pluginId: this.id,
        route: '/tabs/rtgs',
        order: 20,
        enabled: true,
        showOnHome: true,
        group: 'Transfert International',
        sub: 'Virement interbancaire grand montant',
        permission: 'PAYMENT.TRANSFER.CREATE'
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: RTGS_PRODUCT_CODE,
        label: RTGS_FALLBACK_NAME,
        route: '/tabs/rtgs',
        icon: 'globe-outline',
        historyFilter: { label: 'RTGS' }
      }
    ];
  }

  override permissions(): string[] {
    return ['PAYMENT.TRANSFER.CREATE'];
  }
}
