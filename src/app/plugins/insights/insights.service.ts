import { Injectable, computed, inject, signal } from '@angular/core';
import { CategorieDepenseService } from '../../core/spend/categorie-depense.service';
import {
  CATEGORY_SPEND,
  CURRENT_MONTH_TOTAL,
  MONTH_LABEL,
  PREVIOUS_MONTH_TOTAL,
  TOP_MERCHANTS,
  type CategorySpend,
  type MerchantExpense
} from './data';

/** Insights de dépenses — agrégats mensuels (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class InsightsService {
  private readonly catalog = inject(CategorieDepenseService);
  private readonly categoriesSignal = signal<CategorySpend[]>(
    CATEGORY_SPEND.map((c) => ({ ...c }))
  );
  private readonly merchantsSignal = signal<MerchantExpense[]>(
    TOP_MERCHANTS.map((m) => ({ ...m }))
  );
  private readonly selectedCategoryId = signal<string | null>(null);

  readonly categories = computed(() => {
    const byCode = new Map(this.catalog.categories().map((c) => [c.code, c]));
    return this.categoriesSignal().map((row) => {
      const category = byCode.get(row.id);
      return category ? { ...row, label: category.label, icon: category.icon } : row;
    });
  });
  readonly topMerchants = this.merchantsSignal.asReadonly();
  readonly monthLabel = MONTH_LABEL;

  readonly total = computed(() =>
    this.categoriesSignal().reduce((sum, c) => sum + c.amount, 0)
  );

  readonly previousTotal = signal(PREVIOUS_MONTH_TOTAL);

  readonly changePercent = computed(() => {
    const prev = this.previousTotal();
    if (prev <= 0) return 0;
    const current = this.total();
    return Math.round(((current - prev) / prev) * 100);
  });

  readonly isUp = computed(() => this.changePercent() > 0);

  readonly maxCategoryAmount = computed(() =>
    Math.max(...this.categoriesSignal().map((c) => c.amount), 1)
  );

  readonly selectedCategory = computed(() => {
    const id = this.selectedCategoryId();
    return this.categoriesSignal().find((c) => c.id === id) ?? null;
  });

  readonly merchantsForSelected = computed(() => {
    const cat = this.selectedCategory();
    if (!cat) return [];
    return this.merchantsSignal().filter((m) => m.categoryId === cat.id);
  });

  categoryBarWidth(c: CategorySpend): number {
    return Math.round((c.amount / this.maxCategoryAmount()) * 100);
  }

  categoryShare(c: CategorySpend): number {
    const total = this.total();
    if (total <= 0) return 0;
    return Math.round((c.amount / total) * 100);
  }

  selectCategory(id: string): void {
    if (this.categoriesSignal().some((c) => c.id === id)) {
      this.selectedCategoryId.set(id);
    }
  }

  /** Référence statique pour cohérence avec data.ts. */
  readonly demoTotal = CURRENT_MONTH_TOTAL;
}
