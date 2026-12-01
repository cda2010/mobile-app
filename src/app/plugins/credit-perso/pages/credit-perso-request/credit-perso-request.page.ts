import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import { AMOUNT_PRESETS, DEFAULT_RATE, MONTH_PRESETS, PURPOSES } from '../../data';
import { CreditPersoService } from '../../credit-perso.service';

/** Demande de crédit personnel. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './credit-perso-request.page.html',
  styleUrls: ['./credit-perso-request.page.scss']
})
export class CreditPersoRequestPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(CreditPersoService);

  readonly amounts = AMOUNT_PRESETS;
  readonly months = MONTH_PRESETS;
  readonly purposes = PURPOSES;

  readonly amount = signal(1_000_000);
  readonly term = signal(36);
  readonly rate = signal(DEFAULT_RATE);
  readonly purpose = signal(PURPOSES[0]);

  readonly monthly = computed(() =>
    this.store.simulate(this.amount(), this.term(), this.rate())
  );

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async submit(): Promise<void> {
    const req = this.store.submitRequest({
      amount: this.amount(),
      months: this.term(),
      rate: this.rate(),
      purpose: this.purpose()
    });
    const state: ConfirmState = {
      title: 'Demande enregistrée',
      amount: req.amount,
      body: this.i18n.t('creditPerso.requestOk', {
        amount: formatFcfa(req.monthlyPayment)
      }),
      ref: req.id.toUpperCase(),
      fee: 0,
      rows: [
        { k: 'Montant', v: formatFcfa(req.amount) },
        { k: 'Durée', v: `${req.months} mois` },
        { k: 'Taux', v: `${req.rate} %` },
        { k: 'Mensualité', v: formatFcfa(req.monthlyPayment) },
        { k: 'Objet', v: req.purpose }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
