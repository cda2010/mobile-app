import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { CarteControlesService } from '../../carte-controles.service';

/** Plafond journalier de la carte virtuelle. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './carte-controles-limits.page.html',
  styleUrls: ['./carte-controles-limits.page.scss']
})
export class CarteControlesLimitsPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(CarteControlesService);

  readonly limit = signal(this.store.state().dailyLimit);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async save(): Promise<void> {
    this.store.setDailyLimit(this.limit());
    const t = await this.toast.create({
      message: this.i18n.t('carte.limitSaved', {
        amount: formatFcfa(this.store.state().dailyLimit)
      }),
      duration: 2200,
      color: 'dark'
    });
    await t.present();
  }
}
