import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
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
  scheduleIcon,
  scheduleSub
} from '../../schedule.model';

/** Liste des paiements programmés (actifs + suspendus). */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, P2LoaderComponent],
  templateUrl: './paiements-programmes.page.html',
  styleUrls: ['./paiements-programmes.page.scss']
})
export class PaiementsProgrammesPage implements OnInit {
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly items = signal<ScheduledPaymentRow[]>([]);

  readonly countLabel = computed(() => {
    const n = this.items().length;
    return this.i18n.t(n > 1 ? 'schedule.count' : 'schedule.countOne', { count: n });
  });

  async ngOnInit(): Promise<void> {
    try {
      await this.auth.ensurePayment2Session();
      await this.reload();
    } finally {
      this.loading.set(false);
    }
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.loading()) return;
    await this.reload();
  }

  private async reload(): Promise<void> {
    const rows = await firstValueFrom(this.api.listScheduledPayments());
    this.items.set((rows || []).map(mapScheduledPayment).filter((r) => r.id));
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  icon(row: ScheduledPaymentRow): string {
    return scheduleIcon(row);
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

  nextLabel(row: ScheduledPaymentRow): string {
    return this.i18n.t('schedule.next', { date: this.formatDate(row.nextRunAt) });
  }

  formatDate(iso: string): string {
    if (!iso) return '—';
    try {
      return new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  }

  open(row: ScheduledPaymentRow): void {
    void this.router.navigate(['/paiements-programmes-detail'], {
      queryParams: { id: row.id }
    });
  }
}
