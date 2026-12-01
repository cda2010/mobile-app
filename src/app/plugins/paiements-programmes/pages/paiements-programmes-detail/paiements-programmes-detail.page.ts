import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
import { AuthService } from '../../../../core/auth/auth.service';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { P2LoaderComponent } from '../../../../shared/components/p2-loader.component';
import {
  ScheduledPaymentRow,
  mapScheduledPayment,
  scheduleSub
} from '../../schedule.model';

/** Détail + actions suspendre / reprendre / supprimer. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, P2LoaderComponent],
  templateUrl: './paiements-programmes-detail.page.html',
  styleUrls: ['./paiements-programmes-detail.page.scss']
})
export class PaiementsProgrammesDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly alerts = inject(AlertController);

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly item = signal<ScheduledPaymentRow | null>(null);

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensurePayment2Session();
      const id = this.route.snapshot.queryParamMap.get('id');
      if (!id) return;
      const raw = await firstValueFrom(this.api.getScheduledPayment(id));
      this.item.set(mapScheduledPayment(raw));
    } finally {
      this.loading.set(false);
    }
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  sub(row: ScheduledPaymentRow): string {
    return scheduleSub(row);
  }

  statusLabel(row: ScheduledPaymentRow): string {
    return row.status === 'PAUSED'
      ? this.i18n.t('schedule.paused')
      : this.i18n.t('schedule.active');
  }

  freqLabel(row: ScheduledPaymentRow): string {
    return this.i18n.t(`schedule.freq.${row.frequency}`);
  }

  formatDate(iso: string): string {
    if (!iso) return '—';
    try {
      return new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  }

  async pause(): Promise<void> {
    const row = this.item();
    if (!row || this.busy()) return;
    this.busy.set(true);
    try {
      const raw = await firstValueFrom(this.api.pauseScheduledPayment(row.id));
      this.item.set(mapScheduledPayment(raw));
      await this.showToast(this.i18n.t('schedule.pauseOk'));
    } finally {
      this.busy.set(false);
    }
  }

  async resume(): Promise<void> {
    const row = this.item();
    if (!row || this.busy()) return;
    this.busy.set(true);
    try {
      const raw = await firstValueFrom(this.api.resumeScheduledPayment(row.id));
      this.item.set(mapScheduledPayment(raw));
      await this.showToast(this.i18n.t('schedule.resumeOk'));
    } finally {
      this.busy.set(false);
    }
  }

  async remove(): Promise<void> {
    const row = this.item();
    if (!row || this.busy()) return;
    const alert = await this.alerts.create({
      header: this.i18n.t('Supprimer'),
      message: this.i18n.t('schedule.deleteConfirm'),
      buttons: [
        { text: this.i18n.t('Annuler') || 'Annuler', role: 'cancel' },
        {
          text: this.i18n.t('Supprimer'),
          role: 'destructive',
          handler: () => {
            void this.doDelete(row.id);
          }
        }
      ]
    });
    await alert.present();
  }

  private async doDelete(id: string): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.deleteScheduledPayment(id));
      await this.showToast(this.i18n.t('schedule.deleteOk'));
      void this.router.navigate(['/paiements-programmes'], { replaceUrl: true });
    } finally {
      this.busy.set(false);
    }
  }

  private async showToast(message: string): Promise<void> {
    const t = await this.toast.create({ message, duration: 2200, color: 'dark' });
    await t.present();
  }
}
