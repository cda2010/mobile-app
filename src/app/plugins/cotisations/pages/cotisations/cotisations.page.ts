import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PERIOD_LABELS, type AssociationPeriod } from '../../data';
import { CotisationsService } from '../../cotisations.service';

/** Liste des associations et statut de cotisation. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './cotisations.page.html',
  styleUrls: ['./cotisations.page.scss']
})
export class CotisationsPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(CotisationsService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'cotisations.count' : 'cotisations.countOne', { count: n });
  });

  readonly dueLabel = computed(() => {
    const n = this.store.dueCount();
    return this.i18n.t(n > 1 ? 'cotisations.dueCount' : 'cotisations.dueCountOne', {
      count: n
    });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  periodLabel(p: AssociationPeriod): string {
    return PERIOD_LABELS[p];
  }

  statusLabel(status: 'PAID' | 'DUE'): string {
    return this.i18n.t(`cotisations.status.${status}`);
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/cotisations-detail'], { queryParams: { id } });
  }
}
