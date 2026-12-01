import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController, ViewWillEnter } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { FideliteService, fideliteErrorMessage } from '../../fidelite.service';

/** Accueil fidélité — solde, niveau, avantages, raccourcis. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './fidelite.page.html',
  styleUrls: ['./fidelite.page.scss']
})
export class FidelitePage implements ViewWillEnter {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(FideliteService);
  readonly filleulCode = signal('');
  readonly busy = signal(false);

  ionViewWillEnter(): void {
    void this.store.refresh();
  }

  readonly pointsLabel = computed(() => {
    const n = this.store.points();
    return this.i18n.t(n > 1 ? 'fidelite.points' : 'fidelite.pointsOne', { count: n });
  });

  readonly nextLabel = computed(() => {
    const next = this.store.nextTier();
    if (!next) return this.i18n.t('fidelite.maxTier');
    return this.i18n.t('fidelite.toNext', {
      count: this.store.pointsToNext(),
      tier: next.label
    });
  });

  readonly recent = computed(() => this.store.history().slice(0, 3));

  formatPts(n: number): string {
    const sign = n > 0 ? '+' : '';
    return `${sign}${n.toLocaleString('fr-FR')}`;
  }

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  onCodeInput(event: Event): void {
    const value = (event.target as HTMLInputElement | null)?.value ?? '';
    this.filleulCode.set(value);
  }

  async obtenirCode(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const code = await this.store.obtenirCode();
      await this.toastMessage(code);
    } catch (error) {
      await this.toastMessage(fideliteErrorMessage(error, this.i18n.t('fidelite.codeFail')));
    } finally {
      this.busy.set(false);
    }
  }

  async accepterCode(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.store.accepterCode(this.filleulCode());
      this.filleulCode.set('');
      await this.toastMessage(this.i18n.t('fidelite.codeOk'));
    } catch (error) {
      await this.toastMessage(fideliteErrorMessage(error, this.i18n.t('fidelite.codeFail')));
    } finally {
      this.busy.set(false);
    }
  }

  private async toastMessage(message: string): Promise<void> {
    const t = await this.toast.create({ message, duration: 2400, color: 'dark' });
    await t.present();
  }
}
