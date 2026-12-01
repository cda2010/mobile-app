import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { SUPPORT_FALLBACK_NAME, SUPPORT_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Aide & support — chat in-app et FAQ (démo locale). */
export class SupportPlugin extends CatalogPlugin {
  readonly id = 'support';
  readonly name = 'Aide & support';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'support',
        parent: 'root',
        loadComponent: () =>
          import('./pages/support/support.page').then((m) => m.SupportPage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'chat',
        label: 'Aide & support',
        icon: 'chatbubbles-outline',
        sub: 'Chat et FAQ',
        route: '/support',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'support-svc',
        label: 'Support',
        icon: 'chatbubbles-outline',
        pluginId: this.id,
        route: '/support',
        order: 17,
        enabled: true,
        showOnHome: true,
        group: 'Compte',
        sub: 'Chat et assistance'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'support',
        label: 'Support',
        icon: 'chatbubbles-outline',
        route: '/support',
        tone: 'soft',
        order: 89
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: SUPPORT_PRODUCT_CODE,
        aliases: ['CHAT_SUPPORT', 'HELP_DESK', 'CUSTOMER_CARE'],
        label: SUPPORT_FALLBACK_NAME,
        route: '/support',
        icon: 'chatbubbles-outline'
      }
    ];
  }
}
