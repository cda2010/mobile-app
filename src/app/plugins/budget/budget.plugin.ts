import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { BUDGET_FALLBACK_NAME, BUDGET_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Budget — enveloppes mensuelles par catégorie (plafond + dépenses). */
export class BudgetPlugin extends CatalogPlugin {
  readonly id = 'budget';
  readonly name = 'Budget';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'budget',
        parent: 'root',
        loadComponent: () =>
          import('./pages/budget/budget.page').then((m) => m.BudgetPage)
      },
      {
        path: 'budget-create',
        parent: 'root',
        loadComponent: () =>
          import('./pages/budget-create/budget-create.page').then(
            (m) => m.BudgetCreatePage
          )
      },
      {
        path: 'budget-detail',
        parent: 'root',
        loadComponent: () =>
          import('./pages/budget-detail/budget-detail.page').then(
            (m) => m.BudgetDetailPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'list',
        label: 'Mes budgets',
        icon: 'pie-chart-outline',
        sub: 'Enveloppes et plafonds',
        route: '/budget',
        order: 10
      },
      {
        id: 'create',
        label: 'Créer un budget',
        icon: 'add-circle-outline',
        sub: 'Nom, catégorie, plafond',
        route: '/budget-create',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'budget-svc',
        label: 'Budget',
        icon: 'pie-chart-outline',
        pluginId: this.id,
        route: '/budget',
        order: 14,
        enabled: true,
        showOnHome: false,
        group: 'Épargne',
        sub: 'Enveloppes mensuelles'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'budget',
        label: 'Budget',
        icon: 'pie-chart-outline',
        route: '/budget',
        tone: 'soft',
        order: 86
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: BUDGET_PRODUCT_CODE,
        aliases: ['BUDGETING', 'ENVELOPES'],
        label: BUDGET_FALLBACK_NAME,
        route: '/budget',
        icon: 'pie-chart-outline'
      }
    ];
  }
}
