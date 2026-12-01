import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import { TontinesService } from '../../tontines.service';

/** Adhésion via code d’invitation. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './tontine-join.page.html',
  styleUrls: ['./tontine-join.page.scss']
})
export class TontineJoinPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly store = inject(TontinesService);

  readonly code = signal('');
  readonly canSubmit = computed(() => this.code().trim().length >= 4);

  async submit(): Promise<void> {
    if (!this.canSubmit()) return;
    const t = this.store.join(this.code());
    if (!t) {
      const toast = await this.toast.create({
        message: this.i18n.t('Code invalide'),
        duration: 2000,
        position: 'bottom'
      });
      await toast.present();
      return;
    }
    const state: ConfirmState = {
      title: 'Tontine rejointe',
      body: this.i18n.t('tontine.joinBody', {
        name: t.name,
        amount: formatFcfa(t.contribution)
      }),
      ref: t.inviteCode,
      fee: 0,
      rows: [
        { k: 'Cotisation', v: formatFcfa(t.contribution) },
        { k: 'Fréquence', v: t.frequency },
        { k: 'Tour en cours', v: `${t.round} / ${t.totalRounds}` }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
