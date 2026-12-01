import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { STATUS_LABELS, type TicketStatus } from '../../data';
import { ReclamationsService } from '../../reclamations.service';

/** Liste des réclamations. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './reclamations.page.html',
  styleUrls: ['./reclamations.page.scss']
})
export class ReclamationsPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(ReclamationsService);

  readonly countLabel = computed(() => {
    const n = this.store.tickets().length;
    return this.i18n.t(n > 1 ? 'rec.count' : 'rec.countOne', { count: n });
  });

  statusLabel(s: TicketStatus): string {
    return STATUS_LABELS[s];
  }

  formatDate(iso: string): string {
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
    void this.router.navigate(['/reclamations-detail'], { queryParams: { id } });
  }
}
