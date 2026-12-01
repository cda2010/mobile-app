import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { ALERTES_FALLBACK_NAME, ALERTES_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Alertes intelligentes — règles et notifications (démo locale). */
export class AlertesPlugin extends CatalogPlugin {
  readonly id = 'alertes';
  readonly name = 'Alertes intelligentes';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'alertes',
        parent: 'root',
        loadComponent: () =>
          import('./pages/alertes/alertes.page').then((m) => m.AlertesPage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Alertes intelligentes',
        icon: 'notifications-outline',
        sub: 'Règles et notifications',
        route: '/alertes',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'alertes-svc',
        label: 'Alertes',
        icon: 'notifications-outline',
        pluginId: this.id,
        route: '/alertes',
        order: 16,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Notifications intelligentes'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'alertes',
        label: 'Alertes',
        icon: 'notifications-outline',
        route: '/alertes',
        tone: 'soft',
        order: 88
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: ALERTES_PRODUCT_CODE,
        aliases: ['SMART_ALERTS', 'NOTIFICATIONS'],
        label: ALERTES_FALLBACK_NAME,
        route: '/alertes',
        icon: 'notifications-outline'
      }
    ];
  }
}
