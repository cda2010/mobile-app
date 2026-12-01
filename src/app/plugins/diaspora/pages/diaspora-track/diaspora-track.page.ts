import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PROVIDER_LABELS, type InboundTransfer } from '../../data';
import { DiasporaService } from '../../diaspora.service';

/** Suivi d’un envoi par référence — recherche et retrait. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './diaspora-track.page.html',
  styleUrls: ['./diaspora-track.page.scss']
})
export class DiasporaTrackPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(DiasporaService);

  readonly reference = signal('');
  readonly searched = signal(false);
  readonly found = signal<InboundTransfer | null>(null);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  providerLabel(t: InboundTransfer): string {
    return PROVIDER_LABELS[t.provider];
  }

  statusLabel(status: InboundTransfer['status']): string {
    return this.i18n.t(`diaspora.status.${status}`);
  }

  search(): void {
    const ref = this.reference().trim();
    this.searched.set(true);
    this.found.set(ref ? this.store.findByReference(ref) : null);
  }

  async collect(): Promise<void> {
    const t = this.found();
    if (!t) return;
    if (t.status !== 'READY') {
      await this.showToast(this.i18n.t('diaspora.collectNotReady'));
      return;
    }
    const updated = this.store.collect(t.id);
    if (!updated) return;
    this.found.set(updated);
    await this.showToast(
      this.i18n.t('diaspora.collectOk', { amount: formatFcfa(updated.amount) })
    );
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toast.create({ message, duration: 2600, color: 'dark' });
    await toast.present();
  }
}
