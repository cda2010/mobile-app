import { CatalogPlugin } from '../_shared/catalog-plugin';
import { PluginFlowEntry, PluginQuickActionEntry, PluginRoute, PluginServiceEntry } from '@coris/plugin-sdk';
import { MERCHANT_FLOWS } from './flows.data';
import { MESSAGES } from './i18n';

/** QR marchand — page plugin `/qr`. */
export class QrPlugin extends CatalogPlugin {
  readonly id = 'qr';
  readonly name = 'Paiement QR';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'qr',
        parent: 'root',
        loadComponent: () => import('./pages/qr/qr.page').then((m) => m.QrPage)
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'merchant',
        label: 'Payer marchand',
        icon: 'storefront-outline',
        pluginId: this.id,
        route: '/qr',
        queryParams: { mode: 'scan' },
        order: 7,
        enabled: true,
        showOnHome: true
      },
      {
        id: 'merchant-svc',
        label: 'Payer un marchand',
        icon: 'qr-code-outline',
        pluginId: this.id,
        route: '/qr',
        queryParams: { mode: 'scan' },
        order: 7,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'QR ou code marchand'
      },
      {
        id: 'receive-payment',
        label: 'Recevoir un paiement',
        icon: 'qr-code-outline',
        pluginId: this.id,
        route: '/qr',
        queryParams: { mode: 'show' },
        order: 8,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Votre QR et votre identifiant'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'receive',
        label: 'Recevoir',
        icon: 'arrow-down-outline',
        route: '/qr',
        queryParams: { mode: 'show' },
        tone: 'ink',
        order: 20
      },
      {
        id: 'scan',
        label: 'Scanner',
        icon: 'qr-code-outline',
        route: '/qr',
        queryParams: { mode: 'scan' },
        tone: 'soft',
        order: 40
      },
      {
        id: 'merchant',
        label: 'Marchand',
        icon: 'storefront-outline',
        route: '/qr',
        queryParams: { mode: 'scan' },
        tone: 'soft',
        order: 90
      }
    ];
  }

  override flows(): PluginFlowEntry[] {
    return MERCHANT_FLOWS;
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'QR_PAY' }];
  }
}
