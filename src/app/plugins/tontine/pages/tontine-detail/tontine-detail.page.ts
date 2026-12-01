import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TontinesService } from '../../tontines.service';

/** Détail d’une tontine — membres, pot, invitation. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './tontine-detail.page.html',
  styleUrls: ['./tontine-detail.page.scss']
})
export class TontineDetailPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(TontinesService);

  readonly tontine = computed(() => this.store.selected());

  readonly roundLabel = computed(() => {
    const t = this.tontine();
    if (!t) return '';
    return this.i18n.t('tontine.round', { round: t.round, total: t.totalRounds });
  });

  readonly paidLabel = computed(() => {
    const t = this.tontine();
    if (!t) return '';
    return this.i18n.t('tontine.paidOf', {
      paid: this.store.paidCount(t),
      total: t.members.length
    });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  pay(): void {
    void this.router.navigate(['/tontine-pay']);
  }

  async share(): Promise<void> {
    const t = this.tontine();
    if (!t) return;
    const text = `${t.name} — ${t.inviteCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: this.i18n.t('Code d’invitation'), text });
        return;
      } catch {
        /* cancel */
      }
    }
    try {
      await navigator.clipboard.writeText(t.inviteCode);
      const toast = await this.toast.create({
        message: this.i18n.t('Copié'),
        duration: 1600,
        position: 'bottom'
      });
      await toast.present();
    } catch {
      /* ignore */
    }
  }
}
