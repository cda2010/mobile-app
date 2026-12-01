import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { DEPOSIT_AMOUNTS } from '../../data';
import { DepotMobileService } from '../../depot-mobile.service';

/** Dépôt chèque — montant, photos simulées, statut PENDING. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './depot-mobile-cheque.page.html',
  styleUrls: ['./depot-mobile-cheque.page.scss']
})
export class DepotMobileChequePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(DepotMobileService);

  readonly amounts = DEPOSIT_AMOUNTS;
  readonly amount = signal(DEPOSIT_AMOUNTS[2]);
  readonly faceCaptured = signal(false);
  readonly versoCaptured = signal(false);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async captureFace(): Promise<void> {
    this.faceCaptured.set(true);
    const t = await this.toast.create({
      message: this.i18n.t('depot.photoFace'),
      duration: 1800,
      color: 'dark'
    });
    await t.present();
  }

  async captureVerso(): Promise<void> {
    this.versoCaptured.set(true);
    const t = await this.toast.create({
      message: this.i18n.t('depot.photoVerso'),
      duration: 1800,
      color: 'dark'
    });
    await t.present();
  }

  canSubmit(): boolean {
    return this.faceCaptured() && this.versoCaptured();
  }

  async submit(): Promise<void> {
    if (!this.canSubmit()) return;
    const deposit = this.store.submitCheque(this.amount());
    const t = await this.toast.create({
      message: this.i18n.t('depot.chequeOk', { amount: formatFcfa(deposit.amount) }),
      duration: 3200,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/depot-mobile']);
  }
}
