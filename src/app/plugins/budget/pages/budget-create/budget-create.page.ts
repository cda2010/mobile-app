import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import { CategorieDepenseService } from '../../../../core/spend/categorie-depense.service';
import { LIMIT_AMOUNTS } from '../../data';
import { BudgetsService } from '../../budgets.service';

/** Création d’une enveloppe budget. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './budget-create.page.html',
  styleUrls: ['./budget-create.page.scss']
})
export class BudgetCreatePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly store = inject(BudgetsService);
  private readonly catalog = inject(CategorieDepenseService);

  readonly limits = LIMIT_AMOUNTS;
  readonly categories = this.catalog.categories;

  readonly name = signal('');
  readonly limit = signal(50_000);
  readonly category = signal('alimentation');

  readonly canSubmit = computed(() => this.name().trim().length >= 2);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  submit(): void {
    if (!this.canSubmit()) return;
    const b = this.store.create({
      name: this.name(),
      limit: this.limit(),
      category: this.category()
    });
    const state: ConfirmState = {
      title: 'Budget créé',
      amount: b.limit,
      body: this.i18n.t('budget.createBody', {
        name: b.name,
        amount: formatFcfa(b.limit)
      }),
      ref: b.id.toUpperCase(),
      fee: 0,
      rows: [
        { k: 'Nom de l’enveloppe', v: b.name },
        { k: 'Catégorie', v: this.catalog.label(b.category) },
        { k: 'Plafond', v: formatFcfa(b.limit) }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
