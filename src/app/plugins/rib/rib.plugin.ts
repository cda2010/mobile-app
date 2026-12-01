import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { RIB_FALLBACK_NAME, RIB_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** RIB / IBAN — consultation, copie et partage des coordonnées bancaires. */
export class RibPlugin extends CatalogPlugin {
  readonly id = 'rib';
  readonly name = 'RIB & IBAN';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'rib',
        parent: 'root',
        loadComponent: () => import('./pages/rib/rib.page').then((m) => m.RibPage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'rib',
        label: 'RIB & IBAN',
        icon: 'qr-code-outline',
        sub: 'Coordonnées bancaires',
        route: '/rib',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'rib-svc',
        label: 'RIB & IBAN',
        icon: 'qr-code-outline',
        pluginId: this.id,
        route: '/rib',
        order: 11,
        enabled: true,
        showOnHome: true,
        group: 'Compte',
        sub: 'Partager vos coordonnées'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'rib',
        label: 'RIB',
        icon: 'qr-code-outline',
        route: '/rib',
        tone: 'soft',
        order: 68
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: RIB_PRODUCT_CODE,
        aliases: ['IBAN', 'ACCOUNT_DETAILS', 'SHARE_RIB'],
        label: RIB_FALLBACK_NAME,
        route: '/rib',
        icon: 'qr-code-outline'
      }
    ];
  }
}
