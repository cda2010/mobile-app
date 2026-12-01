import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { DIASPORA_FALLBACK_NAME, DIASPORA_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Réception d’envois diaspora — suivi et retrait par référence (démo locale). */
export class DiasporaPlugin extends CatalogPlugin {
  readonly id = 'diaspora';
  readonly name = 'Recevoir un envoi';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'diaspora',
        parent: 'root',
        loadComponent: () =>
          import('./pages/diaspora/diaspora.page').then((m) => m.DiasporaPage)
      },
      {
        path: 'diaspora-track',
        parent: 'root',
        loadComponent: () =>
          import('./pages/diaspora-track/diaspora-track.page').then(
            (m) => m.DiasporaTrackPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Recevoir un envoi',
        icon: 'airplane-outline',
        sub: 'Envois entrants diaspora',
        route: '/diaspora',
        order: 10
      },
      {
        id: 'track',
        label: 'Suivre un envoi',
        icon: 'search-outline',
        sub: 'Par référence de retrait',
        route: '/diaspora-track',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'diaspora-svc',
        label: 'Recevoir un envoi',
        icon: 'airplane-outline',
        pluginId: this.id,
        route: '/diaspora',
        order: 22,
        enabled: true,
        showOnHome: true,
        group: 'Transferts',
        sub: 'Envois diaspora entrants'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'diaspora',
        label: 'Recevoir',
        icon: 'airplane-outline',
        route: '/diaspora',
        tone: 'soft',
        order: 52
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: DIASPORA_PRODUCT_CODE,
        aliases: ['REMITTANCE_RECEIVE_UI', 'DIASPORA_INBOUND', 'RECEIVE_MONEY'],
        label: DIASPORA_FALLBACK_NAME,
        route: '/diaspora',
        icon: 'airplane-outline'
      }
    ];
  }
}
