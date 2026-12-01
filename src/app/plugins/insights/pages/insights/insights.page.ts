import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { CategorySpend } from '../../data';
import { InsightsService } from '../../insights.service';

/** Accueil insights — dépenses mensuelles et top commerces. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './insights.page.html',
  styleUrls: ['./insights.page.scss']
})
export class InsightsPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(InsightsService);

  readonly changeLabel = computed(() => {
    const pct = this.store.changePercent();
    if (pct === 0) return this.i18n.t('insights.changeFlat');
    const key = pct > 0 ? 'insights.changeUp' : 'insights.changeDown';
    return this.i18n.t(key, { pct: Math.abs(pct) });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  categoryShare(c: CategorySpend): string {
    return this.i18n.t('insights.categoryShare', {
      pct: this.store.categoryShare(c)
    });
  }

  openCategory(id: string): void {
    this.store.selectCategory(id);
    void this.router.navigate(['/insights-category'], { queryParams: { id } });
  }
}
