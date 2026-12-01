import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { STATUS_LABELS } from '../../data';
import { MicroCreditService } from '../../micro-credit.service';

/** Micro-crédit — jauge de score et demande d’offre. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './micro-credit.page.html',
  styleUrls: ['./micro-credit.page.scss']
})
export class MicroCreditPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(MicroCreditService);

  readonly gaugeRotation = computed(() => {
    const pct = this.store.score() / 100;
    return `${Math.min(180, pct * 180)}deg`;
  });

  readonly statusLabel = computed(() => STATUS_LABELS[this.store.status()]);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async requestOffer(): Promise<void> {
    if (!this.store.isEligible() || this.store.status() === 'pending') return;
    this.store.requestOffer();
    const t = await this.toast.create({
      message: this.i18n.t('microCredit.offerOk'),
      duration: 2600,
      color: 'dark'
    });
    await t.present();
  }
}
