import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Carte carburant — liste, ajout, recharge, voucher. */
export class FuelCardPlugin extends CatalogPlugin {
  readonly id = 'fuel-card';
  readonly name = 'Carte carburant';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'fuel-card',
        parent: 'root',
        loadComponent: () =>
          import('./pages/fuel-card/fuel-card.page').then((m) => m.FuelCardPage)
      },
      {
        path: 'fuel-card-add',
        parent: 'root',
        loadComponent: () =>
          import('./pages/fuel-card-add/fuel-card-add.page').then((m) => m.FuelCardAddPage)
      },
      {
        path: 'fuel-card-recharge',
        parent: 'root',
        loadComponent: () =>
          import('./pages/fuel-card-recharge/fuel-card-recharge.page').then(
            (m) => m.FuelCardRechargePage
          )
      },
      {
        path: 'fuel-card-voucher',
        parent: 'root',
        loadComponent: () =>
          import('./pages/fuel-card-voucher/fuel-card-voucher.page').then(
            (m) => m.FuelCardVoucherPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'cards',
        label: 'Mes cartes',
        icon: 'card-outline',
        sub: 'Soldes et réseaux',
        route: '/fuel-card',
        order: 10
      },
      {
        id: 'add',
        label: 'Ajouter une carte',
        icon: 'add-circle-outline',
        sub: 'Nouvelle carte carburant',
        route: '/fuel-card-add',
        order: 20
      },
      {
        id: 'recharge',
        label: 'Recharger une carte',
        icon: 'flash-outline',
        sub: 'Créditée immédiatement · sans frais',
        route: '/fuel-card-recharge',
        order: 30
      },
      {
        id: 'voucher',
        label: 'Créer un voucher',
        icon: 'ticket-outline',
        sub: 'Partager un code station',
        route: '/fuel-card-voucher',
        order: 40
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'fuel-card',
        label: 'Carte carburant',
        icon: 'flame-outline',
        pluginId: this.id,
        route: '/fuel-card',
        order: 9,
        enabled: true,
        showOnHome: true
      },
      {
        id: 'fuel-card-svc',
        label: 'Carte carburant',
        icon: 'flame-outline',
        pluginId: this.id,
        route: '/fuel-card',
        order: 10,
        enabled: true,
        showOnHome: false,
        group: 'Mobilité',
        sub: 'Plein et vouchers'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'fuel-card',
        label: 'Carburant',
        icon: 'flame-outline',
        route: '/fuel-card',
        tone: 'soft',
        order: 85
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'FUEL_CARD' }];
  }
}
