import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { DECOUVERT_FALLBACK_NAME, DECOUVERT_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Découvert autorisé — suivi de l’utilisation et demande d’augmentation (démo). */
export class DecouvertPlugin extends CatalogPlugin {
  readonly id = 'decouvert';
  readonly name = 'Découvert';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'decouvert',
        parent: 'root',
        loadComponent: () =>
          import('./pages/decouvert/decouvert.page').then((m) => m.DecouvertPage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'decouvert',
        label: 'Découvert',
        icon: 'speedometer-outline',
        sub: 'Autorisation et usage',
        route: '/decouvert',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'decouvert-svc',
        label: 'Découvert',
        icon: 'speedometer-outline',
        pluginId: this.id,
        route: '/decouvert',
        order: 13,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Suivi du découvert'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'decouvert',
        label: 'Découvert',
        icon: 'speedometer-outline',
        route: '/decouvert',
        tone: 'soft',
        order: 74
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: DECOUVERT_PRODUCT_CODE,
        aliases: ['OVERDRAFT', 'AUTHORIZATION'],
        label: DECOUVERT_FALLBACK_NAME,
        route: '/decouvert',
        icon: 'speedometer-outline'
      }
    ];
  }
}
