import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { RibService } from '../../rib.service';

/** Coordonnées RIB / IBAN — copie, partage, QR recevoir. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './rib.page.html',
  styleUrls: ['./rib.page.scss']
})
export class RibPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(RibService);

  async copy(field: string, value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* démo hors navigateur */
    }
    const t = await this.toast.create({
      message: this.i18n.t('rib.copied', { field }),
      duration: 1800,
      color: 'dark'
    });
    await t.present();
  }

  async share(): Promise<void> {
    const c = this.store.coords();
    const text = `${c.accountName}\nIBAN: ${this.store.formattedIban()}\nBIC: ${c.bic}\n${c.bankName}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'RIB', text });
        return;
      }
    } catch {
      /* annulé ou indisponible */
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* ignore */
    }
    const t = await this.toast.create({
      message: this.i18n.t('rib.shareDemo'),
      duration: 2200,
      color: 'dark'
    });
    await t.present();
  }
}
