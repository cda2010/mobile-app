import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ParrainageService } from '../../parrainage.service';

/** Accueil parrainage — code, stats, filleuls. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './parrainage.page.html',
  styleUrls: ['./parrainage.page.scss']
})
export class ParrainagePage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(ParrainageService);

  readonly invitedLabel = computed(() => {
    const n = this.store.invitedCount();
    return this.i18n.t(n > 1 ? 'parrainage.invited' : 'parrainage.invitedOne', {
      count: n
    });
  });

  readonly earnedLabel = computed(() =>
    this.i18n.t('parrainage.earned', {
      points: this.store.earnedPoints().toLocaleString('fr-FR')
    })
  );

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short'
      });
    } catch {
      return iso;
    }
  }

  async copyCode(): Promise<void> {
    const code = this.store.myCode();
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* ignore */
    }
    const t = await this.toast.create({
      message: this.i18n.t('parrainage.copyOk'),
      duration: 1800,
      color: 'dark'
    });
    await t.present();
  }

  async share(): Promise<void> {
    const text = this.store.shareMessage();
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Coris Money', text });
      } else {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      /* ignore cancel */
    }
    const t = await this.toast.create({
      message: this.i18n.t('parrainage.shareOk'),
      duration: 1800,
      color: 'dark'
    });
    await t.present();
  }

  advance(id: string): void {
    this.store.advance(id);
  }
}
