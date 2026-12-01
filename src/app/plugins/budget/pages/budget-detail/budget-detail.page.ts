import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { CategorieDepenseService } from '../../../../core/spend/categorie-depense.service';
import { EXPENSE_AMOUNTS } from '../../data';
import { BudgetsService } from '../../budgets.service';

/** Détail d’une enveloppe — enregistrement de dépenses. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './budget-detail.page.html',
  styleUrls: ['./budget-detail.page.scss']
})
export class BudgetDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(BudgetsService);
  private readonly catalog = inject(CategorieDepenseService);

  readonly amounts = EXPENSE_AMOUNTS;
  readonly amount = signal(EXPENSE_AMOUNTS[2]);

  readonly budget = computed(() => this.store.selected());
  readonly progress = computed(() => {
    const b = this.budget();
    return b ? this.store.progress(b) : 0;
  });
  readonly history = computed(() => {
    const b = this.budget();
    return b ? this.store.expensesFor(b.id) : [];
  });

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.store.select(id);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  categoryLabel(): string {
    const b = this.budget();
    return b ? this.catalog.label(b.category) : '';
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

  async addExpense(): Promise<void> {
    const b = this.budget();
    if (!b) return;
    const result = this.store.addExpense(b.id, this.amount());
    if (!result) return;
    const t = await this.toast.create({
      message: this.i18n.t('budget.expenseBody', {
        amount: formatFcfa(result.expense.amount),
        name: result.budget.name,
        remaining: formatFcfa(this.store.remainingOf(result.budget))
      }),
      duration: 2600,
      color: 'dark'
    });
    await t.present();
  }
}
