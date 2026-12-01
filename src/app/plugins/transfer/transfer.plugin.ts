import { CatalogPlugin } from '../_shared/catalog-plugin';
import {
  PluginCapability,
  PluginFlowEntry,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';
import { TRANSFER_FLOWS } from './flows.data';
import { MESSAGES } from './i18n';
import { TRANSFER_FALLBACK_NAME, TRANSFER_PRODUCT_CODE } from './product';

/** Transfert — onglet `/tabs/transfer` + flows shell. */
export class TransferPlugin extends CatalogPlugin {
  readonly id = 'transfer';
  readonly name = 'Transfert';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'transfer',
        parent: 'tabs',
        loadComponent: () =>
          import('./pages/transfer-home/transfer-home.page').then((m) => m.TransferHomePage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        label: 'Transfert',
        icon: 'swap-horizontal-outline',
        route: '/tabs/transfer',
        permission: 'PAYMENT.TRANSFER.CREATE'
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'transfer',
        label: 'Transfert',
        icon: 'paper-plane-outline',
        pluginId: this.id,
        route: '/tabs/transfer',
        order: 1,
        enabled: true,
        showOnHome: true,
        permission: 'PAYMENT.TRANSFER.CREATE'
      },
      {
        id: 'send',
        label: 'Envoyer de l’argent',
        icon: 'paper-plane-outline',
        pluginId: this.id,
        route: '/tabs/transfer',
        order: 1,
        enabled: true,
        showOnHome: false,
        group: 'Transferts',
        sub: 'Wallet, banque, autre réseau',
        permission: 'PAYMENT.TRANSFER.CREATE'
      },
      {
        id: 'request',
        label: 'Demander de l’argent',
        icon: 'arrow-down-outline',
        pluginId: this.id,
        route: '/flow',
        queryParams: { id: 'request' },
        order: 2,
        enabled: true,
        showOnHome: false,
        group: 'Transferts',
        sub: 'Lien, QR ou SMS',
        permission: 'PAYMENT.TRANSFER.CREATE'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'send',
        label: 'Envoyer',
        icon: 'arrow-up-outline',
        route: '/tabs/transfer',
        tone: 'primary',
        locked: true,
        order: 10,
        permission: 'PAYMENT.TRANSFER.CREATE'
      }
    ];
  }

  override flows(): PluginFlowEntry[] {
    return TRANSFER_FLOWS;
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: TRANSFER_PRODUCT_CODE,
        label: TRANSFER_FALLBACK_NAME,
        route: '/tabs/transfer',
        icon: 'paper-plane-outline',
        historyFilter: { label: 'Transferts' }
      }
    ];
  }

  override permissions(): string[] {
    return ['PAYMENT.TRANSFER.CREATE'];
  }
}
