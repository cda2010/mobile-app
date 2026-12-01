import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { INSIGHTS_FALLBACK_NAME, INSIGHTS_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Insights dépenses — vue agrégée mensuelle et top commerces (démo locale). */
export class InsightsPlugin extends CatalogPlugin {
  readonly id = 'insights';
  readonly name = 'Insights dépenses';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'insights',
        parent: 'root',
        loadComponent: () =>
          import('./pages/insights/insights.page').then((m) => m.InsightsPage)
      },
      {
        path: 'insights-category',
        parent: 'root',
        loadComponent: () =>
          import('./pages/insights-category/insights-category.page').then(
            (m) => m.InsightsCategoryPage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'home',
        label: 'Insights dépenses',
        icon: 'analytics-outline',
        sub: 'Vue d’ensemble',
        route: '/insights',
        order: 10
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'insights-svc',
        label: 'Insights dépenses',
        icon: 'analytics-outline',
        pluginId: this.id,
        route: '/insights',
        order: 15,
        enabled: true,
        showOnHome: false,
        group: 'Épargne',
        sub: 'Analyse mensuelle'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'insights',
        label: 'Insights',
        icon: 'analytics-outline',
        route: '/insights',
        tone: 'soft',
        order: 88
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: INSIGHTS_PRODUCT_CODE,
        aliases: ['SPENDING_INSIGHTS', 'ANALYTICS'],
        label: INSIGHTS_FALLBACK_NAME,
        route: '/insights',
        icon: 'analytics-outline'
      }
    ];
  }
}
