import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController, ViewWillEnter } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { LoyaltyReward } from '../../data';
import { FideliteService, fideliteErrorMessage } from '../../fidelite.service';

/** Catalogue de récompenses — échange de points. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './fidelite-rewards.page.html',
  styleUrls: ['./fidelite-rewards.page.scss']
})
export class FideliteRewardsPage implements ViewWillEnter {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(FideliteService);
  readonly busy = signal(false);

  ionViewWillEnter(): void {
    void this.store.refresh();
  }

  async redeem(reward: LoyaltyReward): Promise<void> {
    if (this.busy()) return;
    if (!this.store.canRedeem(reward)) {
      await this.toastMessage(this.i18n.t('fidelite.redeemFail'), 'warning');
      return;
    }
    this.busy.set(true);
    try {
      const result = await this.store.echanger(reward.id);
      await this.toastMessage(
        this.i18n.t('fidelite.redeemOk', {
          title: result.title,
          points: result.points.toLocaleString('fr-FR')
        }),
        'dark'
      );
    } catch (error) {
      await this.toastMessage(fideliteErrorMessage(error, this.i18n.t('fidelite.redeemFail')), 'warning');
    } finally {
      this.busy.set(false);
    }
  }

  private async toastMessage(message: string, color: 'dark' | 'warning'): Promise<void> {
    const t = await this.toast.create({ message, duration: 2600, color });
    await t.present();
  }
}
