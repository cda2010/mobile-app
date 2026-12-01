import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CreditImmoService } from '../../credit-immo.service';

/** Liste des prêts immobiliers. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './credit-immo.page.html',
  styleUrls: ['./credit-immo.page.scss']
})
export class CreditImmoPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(CreditImmoService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'creditImmo.count' : 'creditImmo.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  dateLabel(iso: string): string {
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
    void this.router.navigate(['/credit-immo-detail'], { queryParams: { id } });
  }
}
