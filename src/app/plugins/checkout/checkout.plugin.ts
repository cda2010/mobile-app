import { ToolPlugin } from '../_shared/tool-plugin';
import { MESSAGES } from './i18n';
import { PluginRoute } from '@coris/plugin-sdk';

/**
 * Tool checkout — réutilisable par les features (recharge, cotisation…).
 * Non exposé dans Services / home / quick actions.
 */
export class CheckoutPlugin extends ToolPlugin {
  readonly id = 'checkout';
  readonly name = 'Checkout';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'checkout',
        parent: 'root',
        loadComponent: () =>
          import('./pages/checkout/checkout.page').then((m) => m.CheckoutPage)
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [
      {
        id: 'CHECKOUT',
        description: 'Parcours de paiement réutilisable (résumé + PIN + succès)'
      }
    ];
  }
}
