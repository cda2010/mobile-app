import { CatalogPlugin } from '../_shared/catalog-plugin';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';
import { MESSAGES } from './i18n';

/** Paiement facture — onglet `/tabs/bills`. */
export class BillPaymentPlugin extends CatalogPlugin {
  readonly id = 'bill-payment';
  readonly name = 'Paiement facture';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'bills',
        parent: 'tabs',
        loadComponent: () =>
          import('./pages/bill-payment-home/bill-payment-home.page').then((m) => m.BillPaymentHomePage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        label: 'Factures',
        icon: 'receipt-outline',
        route: '/tabs/bills',
        permission: 'PAYMENT.BILL.CREATE'
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'bill-payment',
        label: 'Facturier',
        icon: 'receipt-outline',
        pluginId: this.id,
        route: '/tabs/bills',
        order: 2,
        enabled: true,
        showOnHome: true,
        permission: 'PAYMENT.BILL.CREATE'
      },
      {
        id: 'bill-payment-svc',
        label: 'Facturier',
        icon: 'receipt-outline',
        pluginId: this.id,
        route: '/tabs/bills',
        order: 5,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Électricité, eau, TV, scolarité',
        permission: 'PAYMENT.BILL.CREATE'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'bills',
        label: 'Facturier',
        icon: 'receipt-outline',
        route: '/tabs/bills',
        tone: 'soft',
        order: 50,
        permission: 'PAYMENT.BILL.CREATE'
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: 'BILL_PAYMENT',
        /** Code historique du même produit côté payment-2. */
        aliases: ['PAIEMENT_FACTURE'],
        label: 'Paiement de facture',
        route: '/tabs/bills',
        icon: 'flash-outline',
        historyFilter: { label: 'Factures' }
      }
    ];
  }

  override permissions(): string[] {
    return ['PAYMENT.BILL.CREATE'];
  }
}
