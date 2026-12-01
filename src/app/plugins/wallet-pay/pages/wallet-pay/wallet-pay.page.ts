import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { WalletPayService } from '../../wallet-pay.service';

/** Apple Pay / Google Pay — deux CTA principaux. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './wallet-pay.page.html',
  styleUrls: ['./wallet-pay.page.scss']
})
export class WalletPayPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(WalletPayService);

  async toggleApple(): Promise<void> {
    this.store.toggleApplePay();
    const linked = this.store.state().applePayLinked;
    await this.showToast(
      this.i18n.t(linked ? 'wallet.appleLinked' : 'wallet.appleUnlinked')
    );
  }

  async toggleGoogle(): Promise<void> {
    this.store.toggleGooglePay();
    const linked = this.store.state().googlePayLinked;
    await this.showToast(
      this.i18n.t(linked ? 'wallet.googleLinked' : 'wallet.googleUnlinked')
    );
  }

  private async showToast(message: string): Promise<void> {
    const t = await this.toast.create({ message, duration: 2400, color: 'dark' });
    await t.present();
  }
}
