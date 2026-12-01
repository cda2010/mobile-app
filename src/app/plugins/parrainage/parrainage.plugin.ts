import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { PARRAINAGE_FALLBACK_NAME, PARRAINAGE_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Parrainage — code, partage, filleuls (démo locale). */
export class ParrainagePlugin extends CatalogPlugin {
  readonly id = 'parrainage';
  readonly name = 'Parrainage';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'parrainage',
        parent: 'root',
        loadComponent: () =>
          import('./pages/parrainage/parrainage.page').then((m) => m.ParrainagePage)
      },
      {
        path: 'parrainage-invite',
        parent: 'root',
        loadComponent: () =>
          import('./pages/parrainage-invite/parrainage-invite.page').then(
            (m) => m.ParrainageInvitePage
          )
      },
      {
        path: 'parrainage-code',
        parent: 'root',
        loadComponent: () =>
          import('./pages/parrainage-code/parrainage-code.page').then(
            (m) => m.ParrainageCodePage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Parrainage',
        icon: 'gift-outline',
        sub: 'Inviter et gagner',
        route: '/parrainage',
        order: 10
      },
      {
        id: 'invite',
        label: 'Inviter un proche',
        icon: 'person-add-outline',
        sub: 'Nom et téléphone',
        route: '/parrainage-invite',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'parrainage-svc',
        label: 'Parrainage',
        icon: 'gift-outline',
        pluginId: this.id,
        route: '/parrainage',
        order: 32,
        enabled: true,
        showOnHome: true,
        group: 'Avantages',
        sub: 'Invitez et gagnez des points'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'parrainage',
        label: 'Parrainage',
        icon: 'gift-outline',
        route: '/parrainage',
        tone: 'soft',
        order: 62
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: PARRAINAGE_PRODUCT_CODE,
        aliases: ['REFERRAL', 'INVITE_FRIEND', 'PARRAIN'],
        label: PARRAINAGE_FALLBACK_NAME,
        route: '/parrainage',
        icon: 'gift-outline'
      }
    ];
  }
}
