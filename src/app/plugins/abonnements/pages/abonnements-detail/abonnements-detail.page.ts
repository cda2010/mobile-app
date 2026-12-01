import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { AbonnementsService } from '../../abonnements.service';

/** Détail d’un abonnement — pause / reprise / résiliation. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './abonnements-detail.page.html',
  styleUrls: ['./abonnements-detail.page.scss']
})
export class AbonnementsDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly alerts = inject(AlertController);
  readonly store = inject(AbonnementsService);

  readonly busy = signal(false);

  readonly subscription = computed(() => this.store.selected());

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  statusLabel(): string {
    const s = this.subscription();
    return s ? this.i18n.t(`abonnements.status.${s.status}`) : '';
  }

  freqLabel(): string {
    const s = this.subscription();
    return s ? this.i18n.t(`abonnements.freq.${s.frequency}`) : '';
  }

  formatDate(iso: string): string {
    if (!iso) return '—';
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

  async pause(): Promise<void> {
    const s = this.subscription();
    if (!s || this.busy()) return;
    this.busy.set(true);
    try {
      const updated = this.store.pause(s.id);
      if (updated) await this.showToast(this.i18n.t('abonnements.pauseOk'));
    } finally {
      this.busy.set(false);
    }
  }

  async resume(): Promise<void> {
    const s = this.subscription();
    if (!s || this.busy()) return;
    this.busy.set(true);
    try {
      const updated = this.store.resume(s.id);
      if (updated) await this.showToast(this.i18n.t('abonnements.resumeOk'));
    } finally {
      this.busy.set(false);
    }
  }

  async cancel(): Promise<void> {
    const s = this.subscription();
    if (!s || this.busy()) return;
    const alert = await this.alerts.create({
      header: this.i18n.t('Résilier'),
      message: this.i18n.t('abonnements.cancelConfirm'),
      buttons: [
        { text: this.i18n.t('Annuler'), role: 'cancel' },
        {
          text: this.i18n.t('Résilier'),
          role: 'destructive',
          handler: () => {
            void this.doCancel(s.id);
          }
        }
      ]
    });
    await alert.present();
  }

  private async doCancel(id: string): Promise<void> {
    this.busy.set(true);
    try {
      const updated = this.store.cancel(id);
      if (updated) await this.showToast(this.i18n.t('abonnements.cancelOk'));
    } finally {
      this.busy.set(false);
    }
  }

  private async showToast(message: string): Promise<void> {
    const t = await this.toast.create({ message, duration: 2200, color: 'dark' });
    await t.present();
  }
}
