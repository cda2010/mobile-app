import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { SCOLARITE_FALLBACK_NAME, SCOLARITE_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Frais scolaires — établissements, paiement démo (in-memory). */
export class ScolaritePlugin extends CatalogPlugin {
  readonly id = 'scolarite';
  readonly name = 'Frais scolaires';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'scolarite',
        parent: 'root',
        loadComponent: () =>
          import('./pages/scolarite/scolarite.page').then((m) => m.ScolaritePage)
      },
      {
        path: 'scolarite-pay',
        parent: 'root',
        loadComponent: () =>
          import('./pages/scolarite-pay/scolarite-pay.page').then(
            (m) => m.ScolaritePayPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Frais scolaires',
        icon: 'school-outline',
        sub: 'Établissements',
        route: '/scolarite',
        order: 10
      },
      {
        id: 'pay',
        label: 'Payer les frais',
        icon: 'card-outline',
        sub: 'Élève et trimestre',
        route: '/scolarite-pay',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'scolarite-svc',
        label: 'Frais scolaires',
        icon: 'school-outline',
        pluginId: this.id,
        route: '/scolarite',
        order: 17,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Écoles et collèges'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'scolarite',
        label: 'Scolarité',
        icon: 'school-outline',
        route: '/scolarite',
        tone: 'soft',
        order: 76
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: SCOLARITE_PRODUCT_CODE,
        aliases: ['SCHOOL_FEES', 'EDUCATION'],
        label: SCOLARITE_FALLBACK_NAME,
        route: '/scolarite',
        icon: 'school-outline'
      }
    ];
  }
}
