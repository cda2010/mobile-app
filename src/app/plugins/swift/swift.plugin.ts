import { CatalogPlugin } from '../_shared/catalog-plugin';
import {
  PluginCapability,
  PluginMenuItem,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';
import { MESSAGES } from './i18n';
import { SWIFT_FALLBACK_NAME, SWIFT_PRODUCT_CODE } from './product';

/**
 * Transfert SWIFT — produit payment-2 `SWIFT`, groupe « Transfert International ».
 */
export class SwiftPlugin extends CatalogPlugin {
  readonly id = 'swift';
  readonly name = 'SWIFT';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'swift',
        parent: 'tabs',
        loadComponent: () =>
          import('./pages/swift-home/swift-home.page').then((m) => m.SwiftHomePage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        label: 'Transfert SWIFT',
        icon: 'airplane-outline',
        route: '/tabs/swift',
        permission: 'PAYMENT.TRANSFER.CREATE'
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'swift',
        label: 'SWIFT',
        icon: 'airplane-outline',
        pluginId: this.id,
        route: '/tabs/swift',
        order: 21,
        enabled: true,
        showOnHome: true,
        group: 'Transfert International',
        sub: 'Virement cross-border BIC / IBAN',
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
        id: SWIFT_PRODUCT_CODE,
        // Ancien alias catalogue « Transfert international » → ce parcours.
        aliases: ['INTERNATIONAL_TRANSFER'],
        label: SWIFT_FALLBACK_NAME,
        route: '/tabs/swift',
        icon: 'airplane-outline',
        historyFilter: { label: 'SWIFT' }
      }
    ];
  }

  override permissions(): string[] {
    return ['PAYMENT.TRANSFER.CREATE'];
  }
}
