import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { CREDIT_IMMO_FALLBACK_NAME, CREDIT_IMMO_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Crédit immobilier — suivi des prêts et échéancier (démo locale). */
export class CreditImmoPlugin extends CatalogPlugin {
  readonly id = 'credit-immo';
  readonly name = 'Crédit immobilier';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'credit-immo',
        parent: 'root',
        loadComponent: () =>
          import('./pages/credit-immo/credit-immo.page').then((m) => m.CreditImmoPage)
      },
      {
        path: 'credit-immo-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/credit-immo-detail/credit-immo-detail.page').then(
            (m) => m.CreditImmoDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Crédit immobilier',
        icon: 'home-outline',
        sub: 'Mes prêts en cours',
        route: '/credit-immo',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'credit-immo-svc',
        label: 'Crédit immobilier',
        icon: 'home-outline',
        pluginId: this.id,
        route: '/credit-immo',
        order: 21,
        enabled: true,
        showOnHome: true,
        group: 'Compte',
        sub: 'Suivi des prêts'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'credit-immo',
        label: 'Crédit immo',
        icon: 'home-outline',
        route: '/credit-immo',
        tone: 'soft',
        order: 71
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: CREDIT_IMMO_PRODUCT_CODE,
        aliases: ['MORTGAGE', 'HOME_LOAN'],
        label: CREDIT_IMMO_FALLBACK_NAME,
        route: '/credit-immo',
        icon: 'home-outline'
      }
    ];
  }
}
