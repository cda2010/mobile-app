import { CatalogPlugin } from '../_shared/catalog-plugin';
import { PluginRoute, PluginTabEntry } from '@coris/plugin-sdk';
import { MESSAGES } from './i18n';

/** Historique — onglet `/tabs/history`. */
export class HistoryPlugin extends CatalogPlugin {
  readonly id = 'history';
  readonly name = 'Historique';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'history',
        parent: 'tabs',
        loadComponent: () => import('./pages/history/history.page').then((m) => m.HistoryPage)
      }
    ];
  }

  override tabs(): PluginTabEntry[] {
    return [
      {
        id: 'history',
        label: 'Historique',
        icon: 'receipt-outline',
        route: '/tabs/history',
        order: 20
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'HISTORY' }];
  }
}
