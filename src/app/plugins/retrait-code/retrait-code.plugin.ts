import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { RETRAIT_CODE_FALLBACK_NAME, RETRAIT_CODE_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginMenuItem,
  PluginQuickActionEntry,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

/** Retrait sans carte — génération de code GAB et liste des codes actifs. */
export class RetraitCodePlugin extends CatalogPlugin {
  readonly id = 'retrait-code';
  readonly name = 'Retrait sans carte';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'retrait-code',
        parent: 'root',
        loadComponent: () =>
          import('./pages/retrait-code/retrait-code.page').then((m) => m.RetraitCodePage)
      },
      {
        path: 'retrait-code-active',
        parent: 'root',
        loadComponent: () =>
          import('./pages/retrait-code-active/retrait-code-active.page').then(
            (m) => m.RetraitCodeActivePage
          )
      }
    ];
  }

  override menu(): PluginMenuItem[] {
    return [
      {
        id: 'create',
        label: 'Retrait sans carte',
        icon: 'keypad-outline',
        sub: 'Générer un code GAB',
        route: '/retrait-code',
        order: 10
      },
      {
        id: 'active',
        label: 'Mes codes actifs',
        icon: 'timer-outline',
        sub: 'Codes en cours de validité',
        route: '/retrait-code-active',
        order: 20
      }
    ];
  }

  override services(): PluginServiceEntry[] {
    return [
      {
        id: 'retrait-code-svc',
        label: 'Retrait sans carte',
        icon: 'keypad-outline',
        pluginId: this.id,
        route: '/retrait-code',
        order: 30,
        enabled: true,
        showOnHome: false,
        group: 'Paiements',
        sub: 'Code retrait GAB'
      }
    ];
  }

  override quickActions(): PluginQuickActionEntry[] {
    return [
      {
        id: 'retrait-code',
        label: 'Code GAB',
        icon: 'keypad-outline',
        route: '/retrait-code',
        tone: 'soft',
        order: 57
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities(): PluginCapability[] {
    return [
      {
        id: RETRAIT_CODE_PRODUCT_CODE,
        aliases: ['CARDLESS_WITHDRAWAL', 'ATM_CODE'],
        label: RETRAIT_CODE_FALLBACK_NAME,
        route: '/retrait-code',
        icon: 'keypad-outline'
      }
    ];
  }
}
