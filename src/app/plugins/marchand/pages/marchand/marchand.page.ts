import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { MarchandService } from '../../marchand.service';

/** Accueil marchand — QR placeholder, total du jour, partage. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './marchand.page.html',
  styleUrls: ['./marchand.page.scss']
})
export class MarchandPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(MarchandService);

  readonly countLabel = computed(() => {
    const n = this.store.todayPayments().length;
    return this.i18n.t(n > 1 ? 'marchand.count' : 'marchand.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  async share(): Promise<void> {
    const text = this.store.shareText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: this.i18n.t('marchand.shareTitle'),
          text
        });
        return;
      } catch {
        /* cancel */
      }
    }
    try {
      await navigator.clipboard.writeText(this.store.profile().tillCode);
      const t = await this.toast.create({
        message: this.i18n.t('Copié'),
        duration: 1600,
        position: 'bottom'
      });
      await t.present();
    } catch {
      /* ignore */
    }
  }
}
