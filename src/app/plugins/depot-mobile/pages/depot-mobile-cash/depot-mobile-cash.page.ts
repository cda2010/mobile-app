import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { DEPOSIT_AMOUNTS } from '../../data';
import { DepotMobileService } from '../../depot-mobile.service';

/** Dépôt espèces — montant et code agence généré. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './depot-mobile-cash.page.html',
  styleUrls: ['./depot-mobile-cash.page.scss']
})
export class DepotMobileCashPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(DepotMobileService);

  readonly amounts = DEPOSIT_AMOUNTS;
  readonly amount = signal(DEPOSIT_AMOUNTS[2]);
  readonly lastCode = signal<string | null>(null);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async submit(): Promise<void> {
    const deposit = this.store.submitCash(this.amount());
    this.lastCode.set(deposit.pickupCode ?? null);
    const t = await this.toast.create({
      message: this.i18n.t('depot.cashOk', {
        code: deposit.pickupCode ?? '—',
        amount: formatFcfa(deposit.amount)
      }),
      duration: 3200,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/depot-mobile']);
  }
}
