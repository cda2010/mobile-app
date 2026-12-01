import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { MealTicketsService } from '../../meal-tickets.service';

/** Liste des tickets restaurant. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './meal-ticket.page.html',
  styleUrls: ['./meal-ticket.page.scss']
})
export class MealTicketPage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(MealTicketsService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'meal.cardsCount' : 'meal.cardCount', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
