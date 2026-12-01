import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry,
  PluginTabEntry
} from '@coris/plugin-sdk';

/** Cartes — page plugin `/tabs/card`. */
export class CardPlugin extends CatalogPlugin {
  readonly id = 'card';
  readonly name = 'Cartes';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'card',
        parent: 'tabs',
        loadComponent: () => import('./pages/card/card.page').then((m) => m.CardPage)
      }
    ];
  }

  override tabs(): PluginTabEntry[] {
    return [
      {
        id: 'card',
        label: 'Carte',
        icon: 'card-outline',
        route: '/tabs/card',
        order: 70
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'card',
        label: 'Carte',
        icon: 'card-outline',
        pluginId: this.id,
        route: '/tabs/card',
        order: 4,
        enabled: true,
        showOnHome: true
      },
      {
        id: 'card-svc',
        label: 'Cartes',
        icon: 'card-outline',
        pluginId: this.id,
        route: '/tabs/card',
        order: 5,
        enabled: true,
        showOnHome: false,
        group: 'Banque',
        sub: 'Virtuelle et physique'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'card',
        label: 'Carte',
        icon: 'card-outline',
        route: '/tabs/card',
        tone: 'soft',
        order: 70
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'CARD' }];
  }
}
