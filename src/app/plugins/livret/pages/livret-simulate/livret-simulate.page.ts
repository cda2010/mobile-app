import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { SIMULATE_AMOUNTS, SIMULATE_MONTHS } from '../../data';
import { LivretService } from '../../livret.service';

/** Simulateur d’intérêts sur le livret. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './livret-simulate.page.html',
  styleUrls: ['./livret-simulate.page.scss']
})
export class LivretSimulatePage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(LivretService);

  readonly amounts = SIMULATE_AMOUNTS;
  readonly monthsOptions = SIMULATE_MONTHS;

  readonly amount = signal(SIMULATE_AMOUNTS[2]);
  readonly months = signal(SIMULATE_MONTHS[2]);

  readonly interest = computed(() => this.store.simulate(this.amount(), this.months()));

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async runSimulation(): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t('livret.simResult', {
        amount: formatFcfa(this.amount()),
        months: this.months(),
        interest: formatFcfa(this.interest()),
        rate: this.store.state().rateApr
      }),
      duration: 3200,
      color: 'dark'
    });
    await t.present();
  }
}
