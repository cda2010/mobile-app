import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { MARKETPLACE_FALLBACK_NAME, MARKETPLACE_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Marketplace — offres partenaires (démo locale). */
export class MarketplacePlugin extends CatalogPlugin {
  readonly id = 'marketplace';
  readonly name = 'Marketplace';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'marketplace',
        parent: 'root',
        loadComponent: () =>
          import('./pages/marketplace/marketplace.page').then((m) => m.MarketplacePage)
      },
      {
        path: 'marketplace-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/marketplace-detail/marketplace-detail.page').then(
            (m) => m.MarketplaceDetailPage
          )
      },
      {
        path: 'marketplace-orders',
        parent: 'root',
        loadComponent: () =>
          import('./pages/marketplace-orders/marketplace-orders.page').then(
            (m) => m.MarketplaceOrdersPage
          )
      },
      {
        path: 'marketplace-pay',
        parent: 'root',
        loadComponent: () =>
          import('./pages/marketplace-pay/marketplace-pay.page').then(
            (m) => m.MarketplacePayPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Marketplace',
        icon: 'bag-handle-outline',
        sub: 'Offres partenaires',
        route: '/marketplace',
        order: 10
      },
      {
        id: 'orders',
        label: 'Mes achats',
        icon: 'receipt-outline',
        sub: 'Historique marketplace',
        route: '/marketplace-orders',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'marketplace-svc',
        label: 'Marketplace',
        icon: 'bag-handle-outline',
        pluginId: this.id,
        route: '/marketplace',
        order: 34,
        enabled: true,
        showOnHome: true,
        group: 'Avantages',
        sub: 'Boutique partenaires'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'marketplace',
        label: 'Marketplace',
        icon: 'bag-handle-outline',
        route: '/marketplace',
        tone: 'soft',
        order: 64
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: MARKETPLACE_PRODUCT_CODE,
        aliases: ['BOUTIQUE', 'SHOP', 'ECOMMERCE'],
        label: MARKETPLACE_FALLBACK_NAME,
        route: '/marketplace',
        icon: 'bag-handle-outline'
      }
    ];
  }
}
