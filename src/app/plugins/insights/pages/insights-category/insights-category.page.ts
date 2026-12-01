import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { InsightsService } from '../../insights.service';

/** Détail d’une catégorie de dépenses. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './insights-category.page.html',
  styleUrls: ['./insights-category.page.scss']
})
export class InsightsCategoryPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  readonly store = inject(InsightsService);

  readonly category = computed(() => this.store.selectedCategory());
  readonly merchants = computed(() => this.store.merchantsForSelected());

  readonly shareLabel = computed(() => {
    const c = this.category();
    if (!c) return '';
    return this.i18n.t('insights.categoryShare', {
      pct: this.store.categoryShare(c)
    });
  });

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.selectCategory(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
