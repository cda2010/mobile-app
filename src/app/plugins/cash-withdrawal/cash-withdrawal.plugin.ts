import { CatalogPlugin } from '../_shared/catalog-plugin';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';
import { MESSAGES } from './i18n';
import { CASH_OUT_FALLBACK_NAME, CASH_OUT_PRODUCT_CODE } from './product';

/** Retrait cash — produit payment-2 `CASH_OUT`. */
export class CashWithdrawalPlugin extends CatalogPlugin {
  readonly id = 'cash-withdrawal';
  readonly name = 'Retrait cash';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'retrait',
        parent: 'root',
        loadComponent: () => import('./pages/retrait/retrait.page').then((m) => m.RetraitPage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        label: 'Retrait',
        icon: 'cash-outline',
        route: '/retrait',
        permission: 'PAYMENT.TRANSFER.CREATE'
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'cash-withdrawal',
        label: 'Retrait cash',
        icon: 'cash-outline',
        pluginId: this.id,
        route: '/retrait',
        order: 3,
        enabled: true,
        showOnHome: true,
        permission: 'PAYMENT.TRANSFER.CREATE'
      },
      {
        id: 'cash-withdrawal-svc',
        label: 'Retrait cash',
        icon: 'cash-outline',
        pluginId: this.id,
        route: '/retrait',
        order: 3,
        enabled: true,
        showOnHome: false,
        group: 'Transferts',
        sub: 'GAB, agent ou agence',
        permission: 'PAYMENT.TRANSFER.CREATE'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'withdraw',
        label: 'Retrait',
        icon: 'cash-outline',
        route: '/retrait',
        tone: 'soft',
        order: 30,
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
        id: CASH_OUT_PRODUCT_CODE,
        label: CASH_OUT_FALLBACK_NAME,
        route: '/retrait',
        icon: 'cash-outline',
        historyFilter: { label: 'Retraits' }
      }
    ];
  }

  override permissions(): string[] {
    return ['PAYMENT.TRANSFER.CREATE'];
  }
}
