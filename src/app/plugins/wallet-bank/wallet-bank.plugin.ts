import { CatalogPlugin } from '../_shared/catalog-plugin';
import { PluginFlowEntry, PluginServiceEntry } from '@coris/plugin-sdk';
import { WALLET_BANK_FLOWS } from './flows.data';
import { MESSAGES } from './i18n';

/** Wallet ↔ banque — flow shell `/flow?id=w2b`. */
export class WalletBankPlugin extends CatalogPlugin {
  readonly id = 'wallet-bank';
  readonly name = 'Wallet ↔ banque';

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'w2b',
        label: 'Wallet ↔ compte bancaire',
        icon: 'swap-horizontal-outline',
        pluginId: this.id,
        route: '/flow',
        queryParams: { id: 'w2b' },
        order: 4,
        enabled: true,
        showOnHome: false,
        group: 'Transferts',
        sub: 'Gratuit, instantané'
      }
    ];
  }

  override flows(): PluginFlowEntry[] {
    return WALLET_BANK_FLOWS;
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'WALLET_BANK' }];
  }
}
