import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { FuelCardsService } from '../../fuel-cards.service';

/** Liste des cartes carburant + raccourcis d’actions. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './fuel-card.page.html',
  styleUrls: ['./fuel-card.page.scss']
})
export class FuelCardPage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(FuelCardsService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'fuel.cardsCount' : 'fuel.cardCount', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
