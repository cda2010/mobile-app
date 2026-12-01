import { CatalogPlugin } from '../_shared/catalog-plugin';
import { PluginProfileEntry, PluginQuickActionEntry, PluginRoute } from '@coris/plugin-sdk';
import { MESSAGES } from './i18n';

/** Auth — onboarding + verrouillage session. */
export class AuthPlugin extends CatalogPlugin {
  readonly id = 'auth';
  readonly name = 'Authentification';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'onboarding',
        parent: 'root',
        auth: false,
        loadComponent: () => import('./pages/onboarding/onboarding.page').then((m) => m.OnboardingPage)
      }
    ];
  }

  override profileEntries(): PluginProfileEntry[] {
    return [
      {
        id: 'onboarding',
        label: 'Revoir l’onboarding',
        icon: 'refresh-outline',
        order: 80,
        route: '/onboarding',
        queryParams: { step: '0' }
      },
      {
        id: 'lock',
        label: 'Verrouiller la session',
        icon: 'lock-closed-outline',
        order: 90,
        logout: true
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'AUTH' }];
  }
}
