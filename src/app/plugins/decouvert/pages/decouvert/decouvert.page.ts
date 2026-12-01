import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { DecouvertService } from '../../decouvert.service';

/** Suivi du découvert autorisé — jauges et alerte usage élevé. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './decouvert.page.html',
  styleUrls: ['./decouvert.page.scss']
})
export class DecouvertPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(DecouvertService);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  reviewLabel(iso: string): string {
    try {
      return new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  }

  async requestIncrease(): Promise<void> {
    const t = await this.toast.create({
      message: this.i18n.t('decouvert.increaseDemo'),
      duration: 2400,
      color: 'dark'
    });
    await t.present();
  }
}
