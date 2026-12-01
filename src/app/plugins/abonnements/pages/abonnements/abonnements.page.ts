import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { type SubscriptionFilter, type SubscriptionStatus } from '../../data';
import { AbonnementsService } from '../../abonnements.service';

/** Liste des abonnements avec filtre par statut. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './abonnements.page.html',
  styleUrls: ['./abonnements.page.scss']
})
export class AbonnementsPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(AbonnementsService);

  readonly filters: SubscriptionFilter[] = ['ALL', 'ACTIVE', 'PAUSED', 'CANCELLED'];

  readonly countLabel = computed(() => {
    const n = this.store.filtered().length;
    return this.i18n.t(n > 1 ? 'abonnements.count' : 'abonnements.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  filterLabel(f: SubscriptionFilter): string {
    return this.i18n.t(`abonnements.filter.${f}`);
  }

  statusLabel(status: SubscriptionStatus): string {
    return this.i18n.t(`abonnements.status.${status}`);
  }

  freqLabel(freq: string): string {
    return this.i18n.t(`abonnements.freq.${freq}`);
  }

  nextLabel(date: string): string {
    return this.i18n.t('abonnements.next', { date: this.formatDate(date) });
  }

  formatDate(iso: string): string {
    if (!iso) return '—';
    try {
      return new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  }

  setFilter(f: SubscriptionFilter): void {
    this.store.setFilter(f);
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/abonnements-detail'], { queryParams: { id } });
  }
}
