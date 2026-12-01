import { CatalogPlugin } from '../_shared/catalog-plugin';
import { PluginFlowEntry, PluginQuickActionEntry, PluginServiceEntry } from '@coris/plugin-sdk';
import { AIRTIME_FLOWS } from './flows.data';
import { MESSAGES } from './i18n';

/** Crédit & forfaits — flow shell `/flow?id=airtime`. */
export class AirtimePlugin extends CatalogPlugin {
  readonly id = 'airtime';
  readonly name = 'Crédit & forfaits';

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'airtime',
        label: 'Crédit tél.',
        icon: 'phone-portrait-outline',
        pluginId: this.id,
        route: '/flow',
        queryParams: { id: 'airtime' },
        order: 5,
        enabled: true,
        showOnHome: true
      },
      {
        id: 'airtime-svc',
        label: 'Crédit & forfaits',
        icon: 'phone-portrait-outline',
        pluginId: this.id,
        route: '/flow',
        queryParams: { id: 'airtime' },
        order: 6,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Tous opérateurs'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'airtime',
        label: 'Crédit tél.',
        icon: 'phone-portrait-outline',
        route: '/flow',
        queryParams: { id: 'airtime' },
        tone: 'soft',
        order: 60
      }
    ];
  }

  override flows(): PluginFlowEntry[] {
    return AIRTIME_FLOWS;
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'AIRTIME' }];
  }
}
