import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { CheckoutService } from '../../../checkout/checkout.service';
import { RECHARGE_AMOUNTS } from '../../data';
import { FuelCardsService } from '../../fuel-cards.service';

/** Recharge d’une carte carburant — délègue le paiement au tool checkout. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './fuel-card-recharge.page.html',
  styleUrls: ['./fuel-card-recharge.page.scss']
})
export class FuelCardRechargePage {
  private readonly i18n = inject(I18nService);
  private readonly checkout = inject(CheckoutService);
  readonly store = inject(FuelCardsService);

  readonly amounts = RECHARGE_AMOUNTS;
  readonly amount = signal<number>(RECHARGE_AMOUNTS[1]);

  readonly canSubmit = computed(
    () => !!this.store.selected() && this.amount() > 0
  );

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
      pluginId: 'fuel-card',
      intent: 'recharge',
      amount: amt,
      title: 'Recharger une carte',
      subtitle: `${label} · •••• ${last4}`,
      successTitle: 'Recharge effectuée',
      successBody: this.i18n.t('fuel.rechargeBody', {
        amount: formatFcfa(amt),
        label,
        last4
      }),
      partyLabel: 'Carte carburant',
      partyName: label,
      partySub: `•••• ${last4}`,
      partyIcon: 'flame-outline',
      rows: [
        { k: 'Nom de la carte', v: label },
        { k: 'Réseau de stations', v: card.network }
      ],
      fee: 0,
      returnTo: '/fuel-card',
      payload: { cardId, amount: amt },
      commit: () => {
        const updated = this.store.recharge(cardId, amt);
        if (!updated) throw new Error('recharge_failed');
      }
    });
  }
}
