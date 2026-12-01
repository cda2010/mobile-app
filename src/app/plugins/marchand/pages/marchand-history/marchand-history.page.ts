import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { MarchandService } from '../../marchand.service';

/** Historique des encaissements marchand. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './marchand-history.page.html',
  styleUrls: ['./marchand-history.page.scss']
})
export class MarchandHistoryPage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(MarchandService);

  readonly countLabel = computed(() => {
    const n = this.store.paymentCount();
    return this.i18n.t(n > 1 ? 'marchand.count' : 'marchand.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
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
}
