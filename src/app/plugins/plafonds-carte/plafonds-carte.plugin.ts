import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  PLAFONDS_CARTE_FALLBACK_NAME,
  PLAFONDS_CARTE_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Plafonds carte par canal — DAB, TPE, e-commerce, total journalier (démo locale). */
export class PlafondsCartePlugin extends CatalogPlugin {
  readonly id = 'plafonds-carte';
  readonly name = 'Plafonds carte';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'plafonds-carte',
        parent: 'root',
        loadComponent: () =>
          import('./pages/plafonds-carte/plafonds-carte.page').then(
            (m) => m.PlafondsCartePage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Plafonds carte',
        icon: 'options-outline',
        sub: 'Limites par canal',
        route: '/plafonds-carte',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'plafonds-carte-svc',
        label: 'Plafonds carte',
        icon: 'options-outline',
        pluginId: this.id,
        route: '/plafonds-carte',
        order: 20,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Plafonds par canal'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'plafonds-carte',
        label: 'Plafonds carte',
        icon: 'options-outline',
        route: '/plafonds-carte',
        tone: 'soft',
        order: 76
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: PLAFONDS_CARTE_PRODUCT_CODE,
        aliases: ['CARD_LIMITS', 'CHANNEL_LIMITS'],
        label: PLAFONDS_CARTE_FALLBACK_NAME,
        route: '/plafonds-carte',
        icon: 'options-outline'
      }
    ];
  }
}
