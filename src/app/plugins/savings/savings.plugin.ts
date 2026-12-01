import { CatalogPlugin } from '../_shared/catalog-plugin';
import { PluginFlowEntry, PluginServiceEntry } from '@coris/plugin-sdk';
import { SAVINGS_FLOWS } from './flows.data';
import { MESSAGES } from './i18n';

/** Épargne programmée — flow shell `/flow?id=savings`. */
export class SavingsPlugin extends CatalogPlugin {
  readonly id = 'savings';
  readonly name = 'Épargne programmée';

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'savings',
        label: 'Épargne programmée',
        icon: 'leaf-outline',
        pluginId: this.id,
        route: '/flow',
        queryParams: { id: 'savings' },
        order: 8,
        enabled: true,
        showOnHome: false,
        group: 'Banque',
        sub: 'Versement automatique'
      }
    ];
  }

  override flows(): PluginFlowEntry[] {
    return SAVINGS_FLOWS;
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [{ id: 'SAVINGS' }];
  }
}
