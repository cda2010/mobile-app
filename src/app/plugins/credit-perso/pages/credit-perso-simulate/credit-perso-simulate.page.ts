import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { AMOUNT_PRESETS, DEFAULT_RATE, MONTH_PRESETS } from '../../data';
import { CreditPersoService } from '../../credit-perso.service';

/** Simulateur de crédit personnel. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './credit-perso-simulate.page.html',
  styleUrls: ['./credit-perso-simulate.page.scss']
})
export class CreditPersoSimulatePage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(CreditPersoService);

  readonly amounts = AMOUNT_PRESETS;
  readonly months = MONTH_PRESETS;

  readonly amount = signal(1_000_000);
  readonly term = signal(36);
  readonly rate = signal(DEFAULT_RATE);

  readonly monthly = computed(() =>
    this.store.simulate(this.amount(), this.term(), this.rate())
  );
  readonly totalCost = computed(() =>
    this.store.totalCost(this.amount(), this.term(), this.rate())
  );
  readonly interest = computed(() =>
    this.store.interestTotal(this.amount(), this.term(), this.rate())
  );

  readonly monthlyLabel = computed(() =>
    this.i18n.t('creditPerso.monthly', { amount: formatFcfa(this.monthly()) })
  );

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
