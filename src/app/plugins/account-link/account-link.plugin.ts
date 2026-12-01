import { CatalogPlugin } from '../_shared/catalog-plugin';
import { PluginCapability, PluginRoute, PluginServiceEntry } from '@coris/plugin-sdk';
import { MESSAGES } from './i18n';
import { LINK_FALLBACK_NAME, LINK_PRODUCT_CODE } from './product';

/**
 * Rattachement de compte — produit `LINK` de payment-2.
 *
 * Le plugin n'apporte qu'un code produit et une route : le parcours entier
 * (choix du wallet, saisie du numéro, validation, récapitulatif, code, liaison)
 * est décrit par le catalogue et joué par `p2-journey-renderer`.
 *
 * L'action déclarée ici est ce qui fait apparaître « Rattacher un compte » dans
 * la liste des comptes du shell : sans ce plugin, la ligne n'existe pas.
 */
export class AccountLinkPlugin extends CatalogPlugin {
  readonly id = 'account-link';
  readonly name = 'Liaison de compte';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'link-account',
        loadComponent: () =>
          import('./pages/link-account/link-account.page').then((m) => m.LinkAccountPage)
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'link-account',
        label: 'Rattacher un compte',
        icon: 'link-outline',
        pluginId: this.id,
        route: '/link-account',
        order: 5,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Wallet d’un autre réseau'
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: LINK_PRODUCT_CODE,
        aliases: ['REGISTER', 'ACCOUNT_LINK'],
        label: LINK_FALLBACK_NAME,
        route: '/link-account',
        icon: 'link-outline',
        accountAction: { label: 'Rattacher un compte', icon: 'add-outline', order: 10 }
      }
    ];
  }
}
