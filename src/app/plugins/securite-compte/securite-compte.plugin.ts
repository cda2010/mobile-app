import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  SECURITE_COMPTE_FALLBACK_NAME,
  SECURITE_COMPTE_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Sécurité du compte — appareils, biométrie et consentements (démo locale). */
export class SecuriteComptePlugin extends CatalogPlugin {
  readonly id = 'securite-compte';
  readonly name = 'Sécurité & appareils';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'securite-compte',
        parent: 'root',
        loadComponent: () =>
          import('./pages/securite-compte/securite-compte.page').then(
            (m) => m.SecuriteComptePage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'security',
        label: 'Sécurité & appareils',
        icon: 'lock-closed-outline',
        sub: 'Appareils et consentements',
        route: '/securite-compte',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'securite-compte-svc',
        label: 'Sécurité',
        icon: 'lock-closed-outline',
        pluginId: this.id,
        route: '/securite-compte',
        order: 21,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Appareils et consentements'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'securite-compte',
        label: 'Sécurité',
        icon: 'lock-closed-outline',
        route: '/securite-compte',
        tone: 'soft',
        order: 94
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: SECURITE_COMPTE_PRODUCT_CODE,
        aliases: ['DEVICES', 'CONSENT', 'SECURITY_SETTINGS'],
        label: SECURITE_COMPTE_FALLBACK_NAME,
        route: '/securite-compte',
        icon: 'lock-closed-outline'
      }
    ];
  }
}
