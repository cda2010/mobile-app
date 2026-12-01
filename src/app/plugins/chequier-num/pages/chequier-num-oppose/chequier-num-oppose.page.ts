import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ChequierNumService } from '../../chequier-num.service';

/** Opposition d’un chèque numérique disponible. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './chequier-num-oppose.page.html',
  styleUrls: ['./chequier-num-oppose.page.scss']
})
export class ChequierNumOpposePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(ChequierNumService);

  readonly selectedId = signal<string | null>(null);

  select(id: string): void {
    this.selectedId.set(id);
  }

  async confirm(): Promise<void> {
    const id = this.selectedId();
    if (!id) {
      const t = await this.toast.create({
        message: this.i18n.t('chequier.selectHint'),
        duration: 2000,
        color: 'warning'
      });
      await t.present();
      return;
    }

    const result = this.store.oppose(id);
    const message = result
      ? this.i18n.t('chequier.opposeOk', { number: result.number })
      : this.i18n.t('chequier.opposeFail');

    const t = await this.toast.create({ message, duration: 2400, color: 'dark' });
    await t.present();

    if (result) {
      void this.router.navigate(['/chequier-num'], { replaceUrl: true });
    }
  }
}
