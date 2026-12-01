import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  CARTE_CONTROLES_FALLBACK_NAME,
  CARTE_CONTROLES_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Contrôles carte virtuelle — gel, usages, plafond (démo locale). */
export class CarteControlesPlugin extends CatalogPlugin {
  readonly id = 'carte-controles';
  readonly name = 'Contrôles carte';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'carte-controles',
        parent: 'root',
        loadComponent: () =>
          import('./pages/carte-controles/carte-controles.page').then(
            (m) => m.CarteControlesPage
          )
      },
      {
        path: 'carte-controles-limits',
        parent: 'root',
        loadComponent: () =>
          import('./pages/carte-controles-limits/carte-controles-limits.page').then(
            (m) => m.CarteControlesLimitsPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Contrôles carte',
        icon: 'card-outline',
        sub: 'Gel et usages',
        route: '/carte-controles',
        order: 10
      },
      {
        id: 'limits',
        label: 'Plafonds et limites',
        icon: 'speedometer-outline',
        sub: 'Plafond journalier',
        route: '/carte-controles-limits',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'carte-controles-svc',
        label: 'Contrôles carte',
        icon: 'card-outline',
        pluginId: this.id,
        route: '/carte-controles',
        order: 16,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Carte virtuelle'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'carte-controles',
        label: 'Contrôles carte',
        icon: 'card-outline',
        route: '/carte-controles',
        tone: 'soft',
        order: 72
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: CARTE_CONTROLES_PRODUCT_CODE,
        aliases: ['CARD_CONTROLS', 'VIRTUAL_CARD'],
        label: CARTE_CONTROLES_FALLBACK_NAME,
        route: '/carte-controles',
        icon: 'card-outline'
      }
    ];
  }
}
