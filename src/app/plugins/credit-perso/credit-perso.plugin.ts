import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { CREDIT_PERSO_FALLBACK_NAME, CREDIT_PERSO_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Crédit personnel — simulateur et demande (démo locale). */
export class CreditPersoPlugin extends CatalogPlugin {
  readonly id = 'credit-perso';
  readonly name = 'Crédit personnel';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'credit-perso',
        parent: 'root',
        loadComponent: () =>
          import('./pages/credit-perso/credit-perso.page').then((m) => m.CreditPersoPage)
      },
      {
        path: 'credit-perso-simulate',
        parent: 'root',
        loadComponent: () =>
          import('./pages/credit-perso-simulate/credit-perso-simulate.page').then(
            (m) => m.CreditPersoSimulatePage
          )
      },
      {
        path: 'credit-perso-request',
        parent: 'root',
        loadComponent: () =>
          import('./pages/credit-perso-request/credit-perso-request.page').then(
            (m) => m.CreditPersoRequestPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Crédit personnel',
        icon: 'cash-outline',
        sub: 'Offres et simulateur',
        route: '/credit-perso',
        order: 10
      },
      {
        id: 'simulate',
        label: 'Simuler',
        icon: 'calculator-outline',
        sub: 'Mensualité estimée',
        route: '/credit-perso-simulate',
        order: 20
      },
      {
        id: 'request',
        label: 'Demander',
        icon: 'document-text-outline',
        sub: 'Soumettre une demande',
        route: '/credit-perso-request',
        order: 30
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'credit-perso-svc',
        label: 'Crédit personnel',
        icon: 'cash-outline',
        pluginId: this.id,
        route: '/credit-perso',
        order: 20,
        enabled: true,
        showOnHome: true,
        group: 'Compte',
        sub: 'Simulateur et demande'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'credit-perso',
        label: 'Crédit perso',
        icon: 'cash-outline',
        route: '/credit-perso',
        tone: 'soft',
        order: 70
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: CREDIT_PERSO_PRODUCT_CODE,
        aliases: ['PERSONAL_LOAN', 'LOAN_SIMULATOR'],
        label: CREDIT_PERSO_FALLBACK_NAME,
        route: '/credit-perso',
        icon: 'cash-outline'
      }
    ];
  }
}
