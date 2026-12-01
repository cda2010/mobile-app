import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ID_TYPES } from '../../data';
import { KycService } from '../../kyc.service';

/** Mise à jour du dossier KYC (démo). */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './kyc-update.page.html',
  styleUrls: ['./kyc-update.page.scss']
})
export class KycUpdatePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly store = inject(KycService);

  readonly idTypes = ID_TYPES;
  readonly idType = signal(this.store.idType());
  readonly address = signal(this.store.address());
  readonly expiryDate = signal(this.store.expiryDate());

  async submit(): Promise<void> {
    this.store.submitUpdate({
      idType: this.idType(),
      address: this.address(),
      expiryDate: this.expiryDate()
    });
    const t = await this.toast.create({
      message: this.i18n.t('kyc.updateOk'),
      duration: 2400,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/kyc'], { replaceUrl: true });
  }
}
