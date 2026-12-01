import { CatalogPlugin } from '../_shared/catalog-plugin';
import { PluginQuickActionEntry, PluginRoute, PluginServiceEntry } from '@coris/plugin-sdk';
import { MESSAGES } from './i18n';

/** Chéquier — page plugin `/cheque`. */
export class ChequePlugin extends CatalogPlugin {
  readonly id = 'cheque';
  readonly name = 'Chéquier';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'cheque',
        parent: 'root',
        loadComponent: () => import('./pages/cheque/cheque.page').then((m) => m.ChequePage)
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'cheque',
        label: 'Chéquier',
        icon: 'book-outline',
        pluginId: this.id,
        route: '/cheque',
        order: 6,
        enabled: true,
        showOnHome: true
      },
      {
        id: 'cheque-svc',
        label: 'Demande de chéquier',
        icon: 'document-text-outline',
        pluginId: this.id,
        route: '/cheque',
        order: 6,
        enabled: true,
        showOnHome: false,
        group: 'Banque',
        sub: '5 jours ouvrés'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'cheque',
        label: 'Chéquier',
        icon: 'book-outline',
        route: '/cheque',
        tone: 'soft',
        order: 80
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'CHEQUE' }];
  }
}
