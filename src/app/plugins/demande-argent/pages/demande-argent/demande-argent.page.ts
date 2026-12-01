import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { DemandeArgentService } from '../../demande-argent.service';
import type { MoneyRequest } from '../../data';

/** Liste des demandes d’argent. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './demande-argent.page.html',
  styleUrls: ['./demande-argent.page.scss']
})
export class DemandeArgentPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(DemandeArgentService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'demande.count' : 'demande.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  statusLabel(r: MoneyRequest): string {
    return this.store.statusLabel(r.status);
  }

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/demande-argent-detail'], { queryParams: { id } });
  }
}
