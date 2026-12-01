import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { FideliteService } from '../../fidelite.service';

/** Historique des gains et échanges de points. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './fidelite-history.page.html',
  styleUrls: ['./fidelite-history.page.scss']
})
export class FideliteHistoryPage {
  readonly store = inject(FideliteService);

  formatPts(n: number): string {
    const sign = n > 0 ? '+' : '';
    return `${sign}${n.toLocaleString('fr-FR')}`;
  }

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }
}
