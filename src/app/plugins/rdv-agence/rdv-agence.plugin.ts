import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { RDV_AGENCE_FALLBACK_NAME, RDV_AGENCE_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Rendez-vous en agence — liste et réservation (démo locale). */
export class RdvAgencePlugin extends CatalogPlugin {
  readonly id = 'rdv-agence';
  readonly name = 'Rendez-vous agence';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'rdv-agence',
        parent: 'root',
        loadComponent: () =>
          import('./pages/rdv-agence/rdv-agence.page').then((m) => m.RdvAgencePage)
      },
      {
        path: 'rdv-agence-book',
        parent: 'root',
        loadComponent: () =>
          import('./pages/rdv-agence-book/rdv-agence-book.page').then(
            (m) => m.RdvAgenceBookPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Rendez-vous agence',
        icon: 'calendar-outline',
        sub: 'Mes créneaux',
        route: '/rdv-agence',
        order: 10
      },
      {
        id: 'book',
        label: 'Prendre rendez-vous',
        icon: 'add-circle-outline',
        sub: 'Choisir une agence',
        route: '/rdv-agence-book',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'rdv-agence-svc',
        label: 'RDV agence',
        icon: 'calendar-outline',
        pluginId: this.id,
        route: '/rdv-agence',
        order: 19,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Réservation en agence'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'rdv-agence',
        label: 'RDV agence',
        icon: 'calendar-outline',
        route: '/rdv-agence',
        tone: 'soft',
        order: 92
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: RDV_AGENCE_PRODUCT_CODE,
        aliases: ['BRANCH_APPOINTMENT', 'AGENCY_BOOKING'],
        label: RDV_AGENCE_FALLBACK_NAME,
        route: '/rdv-agence',
        icon: 'calendar-outline'
      }
    ];
  }
}
