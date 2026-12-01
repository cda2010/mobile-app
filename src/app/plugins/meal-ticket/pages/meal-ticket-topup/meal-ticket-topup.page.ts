import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { CheckoutService } from '../../../checkout/checkout.service';
import { MealTicketsService } from '../../meal-tickets.service';

const TOPUP_AMOUNTS = [10000, 25000, 50000, 75000] as const;

/** Recharge ticket restaurant — via tool checkout. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './meal-ticket-topup.page.html',
  styleUrls: ['./meal-ticket-topup.page.scss']
})
export class MealTicketTopUpPage {
  private readonly i18n = inject(I18nService);
  private readonly checkout = inject(CheckoutService);
  readonly store = inject(MealTicketsService);

  readonly amounts = TOPUP_AMOUNTS;
  readonly amount = signal<number>(TOPUP_AMOUNTS[1]);
  readonly canSubmit = computed(() => !!this.store.selected() && this.amount() > 0);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  submit(): void {
    const card = this.store.selected();
    const amt = this.amount();
    if (!card || amt <= 0) return;

    const cardId = card.id;
    const label = card.label;
    const last4 = card.last4;

    this.checkout.start({
      pluginId: 'meal-ticket',
      intent: 'topup',
      amount: amt,
      title: 'Recharger mon ticket',
      subtitle: `${label} · •••• ${last4}`,
      successTitle: 'Recharge effectuée',
      successBody: this.i18n.t('meal.topUpBody', {
        amount: formatFcfa(amt),
        label,
        last4
      }),
      partyLabel: 'Ticket restaurant',
      partyName: label,
      partySub: `•••• ${last4}`,
      partyIcon: 'restaurant-outline',
      rows: [
        { k: 'Nom du ticket', v: label },
        { k: 'Émetteur', v: card.issuer }
      ],
      fee: 0,
      returnTo: '/meal-ticket',
      payload: { cardId, amount: amt },
      commit: () => {
        const updated = this.store.topUp(cardId, amt);
        if (!updated) throw new Error('topup_failed');
      }
    });
  }
}
