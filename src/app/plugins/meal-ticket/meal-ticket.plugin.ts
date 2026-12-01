import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Ticket restaurant — soldes, ajout, recharge, paiement. */
export class MealTicketPlugin extends CatalogPlugin {
  readonly id = 'meal-ticket';
  readonly name = 'Ticket restaurant';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'meal-ticket',
        parent: 'root',
        loadComponent: () =>
          import('./pages/meal-ticket/meal-ticket.page').then((m) => m.MealTicketPage)
      },
      {
        path: 'meal-ticket-add',
        parent: 'root',
        loadComponent: () =>
          import('./pages/meal-ticket-add/meal-ticket-add.page').then((m) => m.MealTicketAddPage)
      },
      {
        path: 'meal-ticket-topup',
        parent: 'root',
        loadComponent: () =>
          import('./pages/meal-ticket-topup/meal-ticket-topup.page').then(
            (m) => m.MealTicketTopUpPage
          )
      },
      {
        path: 'meal-ticket-pay',
        parent: 'root',
        loadComponent: () =>
          import('./pages/meal-ticket-pay/meal-ticket-pay.page').then((m) => m.MealTicketPayPage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'cards',
        label: 'Mes tickets',
        icon: 'restaurant-outline',
        sub: 'Soldes et plafonds',
        route: '/meal-ticket',
        order: 10
      },
      {
        id: 'add',
        label: 'Ajouter un ticket',
        icon: 'add-circle-outline',
        sub: 'Lier un titre-resto',
        route: '/meal-ticket-add',
        order: 20
      },
      {
        id: 'topup',
        label: 'Recharger mon ticket',
        icon: 'flash-outline',
        sub: 'Crédit employeur ou perso',
        route: '/meal-ticket-topup',
        order: 30
      },
      {
        id: 'pay',
        label: 'Payer avec mon ticket',
        icon: 'storefront-outline',
        sub: 'Restaurant, café, snack',
        route: '/meal-ticket-pay',
        order: 40
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'meal-ticket',
        label: 'Ticket restaurant',
        icon: 'restaurant-outline',
        pluginId: this.id,
        route: '/meal-ticket',
        order: 11,
        enabled: true,
        showOnHome: true
      },
      {
        id: 'meal-ticket-svc',
        label: 'Ticket restaurant',
        icon: 'restaurant-outline',
        pluginId: this.id,
        route: '/meal-ticket',
        order: 12,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Titres-resto & pause déjeuner'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'meal-ticket',
        label: 'Ticket resto',
        icon: 'restaurant-outline',
        route: '/meal-ticket',
        tone: 'soft',
        order: 87
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'MEAL_TICKET' }];
  }
}
