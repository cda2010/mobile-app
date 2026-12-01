import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  ADD_BENEFICIARY_FALLBACK_NAME,
  ADD_BENEFICIARY_PRODUCT_CODE,
  BENEFICIAIRES_FALLBACK_NAME,
  BENEFICIAIRES_PRODUCT_CODE
} from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Mes bénéficiaires — carnet + parcours d'ajout gateway. */
export class BeneficiairesPlugin extends CatalogPlugin {
  readonly id = 'beneficiaires';
  readonly name = 'Mes bénéficiaires';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'beneficiaires',
        parent: 'root',
        loadComponent: () =>
          import('./pages/beneficiaires/beneficiaires.page').then((m) => m.BeneficiairesPage)
      },
      {
        path: 'beneficiaires-add',
        parent: 'root',
        loadComponent: () =>
          import('./pages/beneficiaires-add/beneficiaires-add.page').then(
            (m) => m.BeneficiairesAddPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes bénéficiaires',
        icon: 'people-outline',
        sub: 'Carnet de transferts',
        route: '/beneficiaires',
        order: 10
      },
      {
        id: 'add',
        label: 'Ajouter un bénéficiaire',
        icon: 'person-add-outline',
        sub: 'Réseau, recherche titulaire, enregistrement',
        route: '/beneficiaires-add',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'beneficiaires-svc',
        label: 'Mes bénéficiaires',
        icon: 'people-outline',
        pluginId: this.id,
        route: '/beneficiaires',
        order: 25,
        enabled: true,
        showOnHome: false,
        group: 'Transferts',
        sub: 'Carnet de transferts'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'beneficiaires',
        label: 'Bénéficiaires',
        icon: 'people-outline',
        route: '/beneficiaires',
        tone: 'soft',
        order: 55
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: BENEFICIAIRES_PRODUCT_CODE,
        aliases: ['BENEFICIARIES', 'TRANSFER_BENEFICIARIES'],
        label: BENEFICIAIRES_FALLBACK_NAME,
        route: '/beneficiaires',
        icon: 'people-outline'
      },
      {
        id: ADD_BENEFICIARY_PRODUCT_CODE,
        aliases: ['AJOUT_BENEFICIAIRE'],
        label: ADD_BENEFICIARY_FALLBACK_NAME,
        route: '/beneficiaires-add',
        icon: 'person-add-outline'
      }
    ];
  }
}
