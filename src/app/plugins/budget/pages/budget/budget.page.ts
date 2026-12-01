import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CategorieDepenseService } from '../../../../core/spend/categorie-depense.service';
import { BudgetsService } from '../../budgets.service';

/** Liste des enveloppes budget du mois. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './budget.page.html',
  styleUrls: ['./budget.page.scss']
})
export class BudgetPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(BudgetsService);
  private readonly catalog = inject(CategorieDepenseService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'budget.count' : 'budget.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  categoryLabel(code: string): string {
    return this.catalog.label(code);
  }

  categoryIcon(code: string): string {
    return this.catalog.icon(code);
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/budget-detail'], { queryParams: { id } });
  }
}
