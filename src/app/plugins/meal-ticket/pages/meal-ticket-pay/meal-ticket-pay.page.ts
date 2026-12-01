import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { CheckoutService } from '../../../checkout/checkout.service';
import { PAY_AMOUNTS } from '../../data';
import { MealTicketsService } from '../../meal-tickets.service';

/** Paiement commerçant — via tool checkout. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './meal-ticket-pay.page.html',
  styleUrls: ['./meal-ticket-pay.page.scss']
})
export class MealTicketPayPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly checkout = inject(CheckoutService);
  readonly store = inject(MealTicketsService);

  readonly amounts = PAY_AMOUNTS;
  readonly amount = signal<number>(PAY_AMOUNTS[1]);
  readonly merchant = signal('Restaurant Le Baobab');

  readonly canSubmit = computed(() => {
    const card = this.store.selected();
    const amt = this.amount();
    return !!card && amt > 0 && this.merchant().trim().length >= 2;
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async submit(): Promise<void> {
    const card = this.store.selected();
    const amt = this.amount();
    const merchant = this.merchant().trim();
    if (!card || amt <= 0 || !merchant) return;

    if (card.balance < amt) {
      await this.showError('Solde insuffisant');
      return;
    }
    if (card.dailyLeft < amt) {
      await this.showError('Plafond journalier atteint');
      return;
    }

    const cardId = card.id;
    const label = card.label;

    this.checkout.start({
      pluginId: 'meal-ticket',
      intent: 'pay',
      amount: amt,
      title: 'Payer avec mon ticket',
      subtitle: merchant,
      successTitle: 'Paiement validé',
      successBody: this.i18n.t('meal.payBody', {
        amount: formatFcfa(amt),
        merchant,
        label
      }),
      partyLabel: 'Commerçant',
      partyName: merchant,
      partySub: label,
      partyIcon: 'storefront-outline',
      rows: [
        { k: 'Commerçant', v: merchant },
        { k: 'Nom du ticket', v: label }
      ],
      fee: 0,
      returnTo: '/meal-ticket',
      payload: { cardId, amount: amt, merchant },
      commit: () => {
        const updated = this.store.pay(cardId, amt, merchant);
        if (!updated) throw new Error('pay_failed');
      }
    });
  }

  private async showError(key: string): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t(key),
      duration: 2000,
      position: 'bottom'
    });
    await t.present();
  }
}
