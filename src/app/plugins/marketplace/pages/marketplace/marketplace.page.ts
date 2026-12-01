import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CATEGORY_ICONS, type OfferCategory } from '../../data';
import { MarketplaceService } from '../../marketplace.service';

const FILTERS: Array<OfferCategory | 'all'> = [
  'all',
  'shopping',
  'food',
  'travel',
  'utilities'
];

/** Catalogue marketplace — filtres + offres. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './marketplace.page.html',
  styleUrls: ['./marketplace.page.scss']
})
export class MarketplacePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(MarketplaceService);
  readonly filters = FILTERS;
  readonly categoryIcons = CATEGORY_ICONS;

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'marketplace.count' : 'marketplace.countOne', {
      count: n
    });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/marketplace-detail'], { queryParams: { id } });
  }

  toggleFav(id: string, event: Event): void {
    event.stopPropagation();
    this.store.toggleFavorite(id);
  }
}
