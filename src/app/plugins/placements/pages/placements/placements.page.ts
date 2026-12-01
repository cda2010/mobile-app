import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { RISK_LABELS } from '../../data';
import { PlacementsService } from '../../placements.service';

/** Catalogue des fonds OPCVM. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './placements.page.html',
  styleUrls: ['./placements.page.scss']
})
export class PlacementsPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(PlacementsService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'placements.count' : 'placements.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  riskLabel(risk: keyof typeof RISK_LABELS): string {
    return RISK_LABELS[risk];
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/placements-detail'], { queryParams: { id } });
  }
}
