import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  EPARGNE_CHALLENGE_FALLBACK_NAME,
  EPARGNE_CHALLENGE_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Défis épargne — objectifs, versements, progression (démo locale). */
export class EpargneChallengePlugin extends CatalogPlugin {
  readonly id = 'epargne-challenge';
  readonly name = 'Défi épargne';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'epargne-challenge',
        parent: 'root',
        loadComponent: () =>
          import('./pages/epargne-challenge/epargne-challenge.page').then(
            (m) => m.EpargneChallengePage
          )
      },
      {
        path: 'epargne-challenge-create',
        parent: 'root',
        loadComponent: () =>
          import('./pages/epargne-challenge-create/epargne-challenge-create.page').then(
            (m) => m.EpargneChallengeCreatePage
          )
      },
      {
        path: 'epargne-challenge-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/epargne-challenge-detail/epargne-challenge-detail.page').then(
            (m) => m.EpargneChallengeDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes défis',
        icon: 'flag-outline',
        sub: 'Objectifs d’épargne',
        route: '/epargne-challenge',
        order: 10
      },
      {
        id: 'create',
        label: 'Créer un défi',
        icon: 'add-circle-outline',
        sub: 'Titre, objectif, durée',
        route: '/epargne-challenge-create',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'epargne-challenge-svc',
        label: 'Défi épargne',
        icon: 'flag-outline',
        pluginId: this.id,
        route: '/epargne-challenge',
        order: 15,
        enabled: true,
        showOnHome: false,
        group: 'Épargne',
        sub: 'Objectifs et défis'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'epargne-challenge',
        label: 'Défi épargne',
        icon: 'flag-outline',
        route: '/epargne-challenge',
        tone: 'soft',
        order: 87
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: EPARGNE_CHALLENGE_PRODUCT_CODE,
        aliases: ['SAVINGS_CHALLENGE', 'GOAL_CHALLENGE'],
        label: EPARGNE_CHALLENGE_FALLBACK_NAME,
        route: '/epargne-challenge',
        icon: 'flag-outline'
      }
    ];
  }
}
