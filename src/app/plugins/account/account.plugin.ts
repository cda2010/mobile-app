import { CatalogPlugin } from '../_shared/catalog-plugin';
import {
  PluginInfoListEntry,
  PluginProfileEntry,
  PluginQuickActionEntry,
  PluginServiceEntry
} from '@coris/plugin-sdk';
import { ACCOUNT_INFO_LISTS } from './lists.data';
import { MESSAGES } from './i18n';

/**
 * Compte — entrées Services (groupe Compte + Relevés) et lignes Profil.
 * Contenu list rendu via shell `/list` (InfoList).
 */
export class AccountPlugin extends CatalogPlugin {
  readonly id = 'account';
  readonly name = 'Compte';

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'statements-svc',
        label: 'Relevés & attestations',
        icon: 'document-outline',
        pluginId: this.id,
        route: '/list',
        queryParams: { id: 'statements' },
        order: 7,
        enabled: true,
        showOnHome: false,
        group: 'Banque',
        sub: 'PDF envoyé par e-mail'
      },
      {
        id: 'kyc',
        label: 'Vérification d’identité',
        icon: 'badge-outline',
        pluginId: this.id,
        route: '/onboarding',
        queryParams: { step: '0' },
        order: 1,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Niveau 2 · plafonds étendus'
      },
      {
        id: 'limits-svc',
        label: 'Plafonds',
        icon: 'speedometer-outline',
        pluginId: this.id,
        route: '/list',
        queryParams: { id: 'limits' },
        order: 2,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Limites UEMOA de votre niveau'
      },
      {
        id: 'agents',
        label: 'Points de vente',
        icon: 'navigate-outline',
        pluginId: this.id,
        route: '/list',
        queryParams: { id: 'agents' },
        order: 3,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Agents à proximité'
      },
        {
          id: 'support-svc',
          label: 'Assistance',
          icon: 'headset-outline',
          pluginId: this.id,
          route: '/list',
          queryParams: { id: 'support' },
          order: 4,
          enabled: true,
          showOnHome: false,
          group: 'Compte',
          sub: '24 h/24'
        }
      ];
    }

  override profileEntries(): PluginProfileEntry[] {
    return [
      {
        id: 'security',
        label: 'Sécurité & code secret',
        icon: 'shield-outline',
        order: 10,
        route: '/list',
        queryParams: { id: 'security' }
      },
      {
        id: 'notifications',
        label: 'Notifications',
        icon: 'notifications-outline',
        order: 20,
        value: '4 nouvelles',
        route: '/list',
        queryParams: { id: 'notifications' }
      },
      {
        id: 'limits',
        label: 'Plafonds du portefeuille',
        icon: 'speedometer-outline',
        order: 40,
        value: '2 000 000 F',
        route: '/list',
        queryParams: { id: 'limits' }
      },
      {
        id: 'statements',
        label: 'Relevés & attestations',
        icon: 'document-text-outline',
        order: 50,
        route: '/list',
        queryParams: { id: 'statements' }
      },
      {
        id: 'referral',
        label: 'Parrainage',
        icon: 'gift-outline',
        order: 60,
        value: 'Inviter',
        route: '/parrainage'
      },
      {
        id: 'support',
        label: 'Assistance',
        icon: 'headset-outline',
        order: 70,
        value: '24 h/24',
        route: '/list',
        queryParams: { id: 'support' }
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'services',
        label: 'Services',
        icon: 'apps-outline',
        route: '/tabs/services',
        tone: 'soft',
        order: 100
      }
    ];
  }

  override infoLists(): PluginInfoListEntry[] {
    return ACCOUNT_INFO_LISTS;
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'ACCOUNT' }];
  }
}
