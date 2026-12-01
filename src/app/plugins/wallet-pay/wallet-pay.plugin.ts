import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { WALLET_PAY_FALLBACK_NAME, WALLET_PAY_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Apple Pay / Google Pay — provisioning démo (link / unlink). */
export class WalletPayPlugin extends CatalogPlugin {
  readonly id = 'wallet-pay';
  readonly name = 'Paiement mobile';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'wallet-pay',
        parent: 'root',
        loadComponent: () =>
          import('./pages/wallet-pay/wallet-pay.page').then(
            (m) => m.WalletPayPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Paiement mobile',
        icon: 'phone-portrait-outline',
        sub: 'Apple Pay et Google Pay',
        route: '/wallet-pay',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'wallet-pay-svc',
        label: 'Paiement mobile',
        icon: 'phone-portrait-outline',
        pluginId: this.id,
        route: '/wallet-pay',
        order: 19,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Apple Pay / Google Pay'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'wallet-pay',
        label: 'Paiement mobile',
        icon: 'phone-portrait-outline',
        route: '/wallet-pay',
        tone: 'soft',
        order: 75
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: WALLET_PAY_PRODUCT_CODE,
        aliases: ['APPLE_PAY', 'GOOGLE_PAY', 'TOKENIZATION'],
        label: WALLET_PAY_FALLBACK_NAME,
        route: '/wallet-pay',
        icon: 'phone-portrait-outline'
      }
    ];
  }
}
