import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { DEPOT_MOBILE_FALLBACK_NAME, DEPOT_MOBILE_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Dépôt mobile — espèces (code agence) ou chèque (photo simulée). */
export class DepotMobilePlugin extends CatalogPlugin {
  readonly id = 'depot-mobile';
  readonly name = 'Dépôt mobile';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'depot-mobile',
        parent: 'root',
        loadComponent: () =>
          import('./pages/depot-mobile/depot-mobile.page').then((m) => m.DepotMobilePage)
      },
      {
        path: 'depot-mobile-cash',
        parent: 'root',
        loadComponent: () =>
          import('./pages/depot-mobile-cash/depot-mobile-cash.page').then(
            (m) => m.DepotMobileCashPage
          )
      },
      {
        path: 'depot-mobile-cheque',
        parent: 'root',
        loadComponent: () =>
          import('./pages/depot-mobile-cheque/depot-mobile-cheque.page').then(
            (m) => m.DepotMobileChequePage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Dépôt mobile',
        icon: 'download-outline',
        sub: 'Espèces ou chèque',
        route: '/depot-mobile',
        order: 10
      },
      {
        id: 'cash',
        label: 'Dépôt espèces',
        icon: 'cash-outline',
        sub: 'Code de retrait agence',
        route: '/depot-mobile-cash',
        order: 20
      },
      {
        id: 'cheque',
        label: 'Dépôt chèque',
        icon: 'document-outline',
        sub: 'Photo face / verso',
        route: '/depot-mobile-cheque',
        order: 30
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'depot-mobile',
        label: 'Dépôt cash',
        icon: 'download-outline',
        pluginId: this.id,
        route: '/depot-mobile',
        order: 2,
        enabled: true,
        showOnHome: true,
        sub: 'Espèces ou chèque'
      },
      {
        id: 'depot-mobile-svc',
        label: 'Dépôt cash',
        icon: 'download-outline',
        pluginId: this.id,
        route: '/depot-mobile',
        order: 2,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Espèces et chèques'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'depot-mobile',
        label: 'Dépôt',
        icon: 'download-outline',
        route: '/depot-mobile',
        tone: 'soft',
        order: 59
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: DEPOT_MOBILE_PRODUCT_CODE,
        aliases: ['MOBILE_DEPOSIT', 'CHEQUE_DEPOSIT', 'CASH_DEPOSIT'],
        label: DEPOT_MOBILE_FALLBACK_NAME,
        route: '/depot-mobile',
        icon: 'download-outline'
      }
    ];
  }
}
