import { CatalogPlugin } from '../_shared/catalog-plugin';
import { PluginHomeWidgetEntry } from '@coris/plugin-sdk';
import { MESSAGES } from './i18n';
import { PromoStripComponent } from './promo-strip.component';

/**
 * Bandeau « Pour vous » sur l’accueil — désactivable via config remote / `enabled`.
 * Pas de tuile Services : uniquement un home widget.
 */
export class PromoPlugin extends CatalogPlugin {
  readonly id = 'promo';
  readonly name = 'Publicité';

  override homeWidgets(): PluginHomeWidgetEntry[] {
    return [
      {
        id: 'promo-strip',
        order: 10,
        component: PromoStripComponent,
        enabled: true
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }
}
