import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { KYC_FALLBACK_NAME, KYC_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Dossier KYC — statut et mise à jour (démo locale). */
export class KycPlugin extends CatalogPlugin {
  readonly id = 'kyc';
  readonly name = 'Mon dossier KYC';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'kyc',
        parent: 'root',
        loadComponent: () =>
          import('./pages/kyc/kyc.page').then((m) => m.KycPage)
      },
      {
        path: 'kyc-update',
        parent: 'root',
        loadComponent: () =>
          import('./pages/kyc-update/kyc-update.page').then((m) => m.KycUpdatePage)
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'status',
        label: 'Mon dossier KYC',
        icon: 'id-card-outline',
        sub: 'Statut et pièces',
        route: '/kyc',
        order: 10
      },
      {
        id: 'update',
        label: 'Mettre à jour',
        icon: 'create-outline',
        sub: 'Adresse et pièce',
        route: '/kyc-update',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'kyc-svc',
        label: 'KYC',
        icon: 'id-card-outline',
        pluginId: this.id,
        route: '/kyc',
        order: 18,
        enabled: true,
        showOnHome: false,
        group: 'Compte',
        sub: 'Dossier d’identité'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'kyc',
        label: 'KYC',
        icon: 'id-card-outline',
        route: '/kyc',
        tone: 'soft',
        order: 91
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: KYC_PRODUCT_CODE,
        aliases: ['IDENTITY', 'CUSTOMER_DUE_DILIGENCE'],
        label: KYC_FALLBACK_NAME,
        route: '/kyc',
        icon: 'id-card-outline'
      }
    ];
  }
}
