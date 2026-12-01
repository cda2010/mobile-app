import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { STATUS_LABELS, type AppointmentStatus } from '../../data';
import { RdvAgenceService } from '../../rdv-agence.service';

/** Liste des rendez-vous en agence. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './rdv-agence.page.html',
  styleUrls: ['./rdv-agence.page.scss']
})
export class RdvAgencePage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(RdvAgenceService);

  readonly countLabel = computed(() => {
    const n = this.store.appointments().length;
    return this.i18n.t(n > 1 ? 'rdv.count' : 'rdv.countOne', { count: n });
  });

  statusLabel(s: AppointmentStatus): string {
    return STATUS_LABELS[s];
  }

  formatDate(iso: string): string {
    try {
      return new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', {
        weekday: 'short',
        day: '2-digit',
        month: 'long'
      });
    } catch {
      return iso;
    }
  }
}
