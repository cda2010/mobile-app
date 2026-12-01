import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { MICRO_CREDIT_FALLBACK_NAME, MICRO_CREDIT_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Micro-crédit — score, éligibilité et demande d’offre (démo locale). */
export class MicroCreditPlugin extends CatalogPlugin {
  readonly id = 'micro-credit';
  readonly name = 'Micro-crédit';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'micro-credit',
        parent: 'root',
        loadComponent: () =>
          import('./pages/micro-credit/micro-credit.page').then((m) => m.MicroCreditPage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Micro-crédit',
        icon: 'pulse-outline',
        sub: 'Score et éligibilité',
        route: '/micro-credit',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'micro-credit-svc',
        label: 'Micro-crédit',
        icon: 'pulse-outline',
        pluginId: this.id,
        route: '/micro-credit',
        order: 22,
        enabled: true,
        showOnHome: true,
        group: 'Compte',
        sub: 'Score et offre'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'micro-credit',
        label: 'Micro-crédit',
        icon: 'pulse-outline',
        route: '/micro-credit',
        tone: 'soft',
        order: 72
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: MICRO_CREDIT_PRODUCT_CODE,
        aliases: ['MICROCREDIT', 'CREDIT_SCORE'],
        label: MICRO_CREDIT_FALLBACK_NAME,
        route: '/micro-credit',
        icon: 'pulse-outline'
      }
    ];
  }
}
