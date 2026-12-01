import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import {
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Assurance — hub + menu interne (contrats, souscription, sinistres, documents). */
export class InsurancePlugin extends CatalogPlugin {
  readonly id = 'insurance';
  readonly name = 'Assurance';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'insurance',
        parent: 'root',
        loadComponent: () => import('./pages/insurance/insurance.page').then((m) => m.InsurancePage)
      },
      {
        path: 'insurance-subscribe',
        parent: 'root',
        loadComponent: () =>
          import('./pages/insurance-subscribe/insurance-subscribe.page').then((m) => m.InsuranceSubscribePage)
      },
      {
        path: 'insurance-contracts',
        parent: 'root',
        loadComponent: () =>
          import('./pages/insurance-contracts/insurance-contracts.page').then((m) => m.InsuranceContractsPage)
      },
      {
        path: 'insurance-claims',
        parent: 'root',
        loadComponent: () =>
          import('./pages/insurance-claims/insurance-claims.page').then((m) => m.InsuranceClaimsPage)
      },
      {
        path: 'insurance-documents',
        parent: 'root',
        loadComponent: () =>
          import('./pages/insurance-documents/insurance-documents.page').then((m) => m.InsuranceDocumentsPage)
      }
    ];
  }

  /** Navigation interne du module — affichée par le hub. */
  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'contracts',
        label: 'Mes contrats',
        icon: 'shield-checkmark-outline',
        sub: 'Couvertures actives',
        route: '/insurance-contracts',
        order: 10
      },
      {
        id: 'subscribe',
        label: 'Souscrire',
        icon: 'add-circle-outline',
        sub: 'Santé, voyage, scolaire',
        route: '/insurance-subscribe',
        order: 20
      },
      {
        id: 'claims',
        label: 'Déclarer un sinistre',
        icon: 'alert-circle-outline',
        sub: 'Assistance sous 24 h',
        route: '/insurance-claims',
        order: 30
      },
      {
        id: 'documents',
        label: 'Documents',
        icon: 'document-text-outline',
        sub: 'Attestations et CGV',
        route: '/insurance-documents',
        order: 40
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'insurance',
        label: 'Assurance',
        icon: 'shield-checkmark-outline',
        pluginId: this.id,
        route: '/insurance',
        order: 8,
        enabled: true,
        showOnHome: true
      },
      {
        id: 'insurance-svc',
        label: 'Assurance',
        icon: 'shield-checkmark-outline',
        pluginId: this.id,
        route: '/insurance',
        order: 9,
        enabled: true,
        showOnHome: false,
        group: 'Banque',
        sub: 'Santé, voyage, scolaire'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'insurance',
        label: 'Assurance',
        icon: 'shield-checkmark-outline',
        route: '/insurance',
        tone: 'soft',
        order: 88
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'INSURANCE' }];
  }
}
