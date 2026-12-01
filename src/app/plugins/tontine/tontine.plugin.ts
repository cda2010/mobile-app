import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { TONTINE_FALLBACK_NAME, TONTINE_PRODUCT_CODE } from './product';
import {
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Tontine — liste, création, adhésion, cotisation. */
export class TontinePlugin extends CatalogPlugin {
  readonly id = 'tontine';
  readonly name = 'Tontine';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'tontine',
        parent: 'root',
        loadComponent: () =>
          import('./pages/tontine/tontine.page').then((m) => m.TontinePage)
      },
      {
        path: 'tontine-create',
        parent: 'root',
        loadComponent: () =>
          import('./pages/tontine-create/tontine-create.page').then((m) => m.TontineCreatePage)
      },
      {
        path: 'tontine-join',
        parent: 'root',
        loadComponent: () =>
          import('./pages/tontine-join/tontine-join.page').then((m) => m.TontineJoinPage)
      },
      {
        path: 'tontine-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/tontine-detail/tontine-detail.page').then((m) => m.TontineDetailPage)
      },
      {
        path: 'tontine-pay',
        parent: 'root',
        loadComponent: () =>
          import('./pages/tontine-pay/tontine-pay.page').then((m) => m.TontinePayPage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes tontines',
        icon: 'people-outline',
        sub: 'Tours et cotisations',
        route: '/tontine',
        order: 10
      },
      {
        id: 'create',
        label: 'Créer une tontine',
        icon: 'add-circle-outline',
        sub: 'Définir cotisation et membres',
        route: '/tontine-create',
        order: 20
      },
      {
        id: 'join',
        label: 'Rejoindre une tontine',
        icon: 'enter-outline',
        sub: 'Avec un code d’invitation',
        route: '/tontine-join',
        order: 30
      },
      {
        id: 'pay',
        label: 'Payer ma cotisation',
        icon: 'cash-outline',
        sub: 'Versement du tour en cours',
        route: '/tontine-pay',
        order: 40
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'tontine',
        label: 'Tontine',
        icon: 'people-circle-outline',
        pluginId: this.id,
        route: '/tontine',
        order: 10,
        enabled: true,
        showOnHome: true
      },
      {
        id: 'tontine-svc',
        label: 'Tontine',
        icon: 'people-circle-outline',
        pluginId: this.id,
        route: '/tontine',
        order: 11,
        enabled: true,
        showOnHome: false,
        group: 'Épargne',
        sub: 'Épargne collective'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'tontine',
        label: 'Tontine',
        icon: 'people-circle-outline',
        route: '/tontine',
        tone: 'soft',
        order: 86
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [
      {
        id: TONTINE_PRODUCT_CODE,
        label: TONTINE_FALLBACK_NAME,
        route: '/tontine',
        icon: 'people-circle-outline'
      }
    ];
  }
}
