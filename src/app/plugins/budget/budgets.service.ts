import { Injectable, computed, signal } from '@angular/core';
import {
  EXPENSE_AMOUNTS,
  INITIAL_BUDGETS,
  type BudgetExpense,
  type BudgetLine
} from './data';

/** État runtime des enveloppes budget (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class BudgetsService {
  private readonly listSignal = signal<BudgetLine[]>(
    INITIAL_BUDGETS.map((b) => ({ ...b }))
  );
  private readonly expensesSignal = signal<BudgetExpense[]>([]);
  private readonly selectedId = signal<string | null>(INITIAL_BUDGETS[0]?.id ?? null);

  readonly list = this.listSignal.asReadonly();
  readonly expenses = this.expensesSignal.asReadonly();

  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((b) => b.id === id) ?? list[0] ?? null;
  });

  readonly count = computed(() => this.listSignal().length);

  readonly totalLimit = computed(() =>
    this.listSignal().reduce((sum, b) => sum + b.limit, 0)
  );

  readonly totalSpent = computed(() =>
    this.listSignal().reduce((sum, b) => sum + b.spent, 0)
  );

  readonly remaining = computed(() =>
    Math.max(0, this.totalLimit() - this.totalSpent())
  );

  progress(b: BudgetLine): number {
    if (b.limit <= 0) return 0;
    return Math.min(100, Math.round((b.spent / b.limit) * 100));
  }

  remainingOf(b: BudgetLine): number {
    return Math.max(0, b.limit - b.spent);
  }

  isOver(b: BudgetLine): boolean {
    return b.spent > b.limit;
  }

  select(id: string): void {
    if (this.listSignal().some((b) => b.id === id)) {
      this.selectedId.set(id);
    }
  }

  expensesFor(budgetId: string): BudgetExpense[] {
    return this.expensesSignal()
      .filter((e) => e.budgetId === budgetId)
      .slice()
      .reverse();
  }

  create(input: {
    name: string;
    limit: number;
    category: string;
  }): BudgetLine {
    const line: BudgetLine = {
      id: 'bg-' + Date.now(),
      name: input.name.trim() || 'Mon budget',
      category: input.category || 'autre',
      limit: Math.max(5_000, input.limit || 50_000),
      spent: 0,
      createdAt: new Date().toISOString().slice(0, 10)
    };
    this.listSignal.update((list) => [...list, line]);
    this.selectedId.set(line.id);
    return line;
  }

  updateLimit(id: string, limit: number): BudgetLine | null {
    const value = Math.max(5_000, Math.round(limit));
    let updated: BudgetLine | null = null;
    this.listSignal.update((list) =>
      list.map((b) => {
        if (b.id !== id) return b;
        updated = { ...b, limit: value };
        return updated;
      })
    );
    return updated;
  }

  addExpense(
    id: string,
    amount: number,
    note = ''
  ): { budget: BudgetLine; expense: BudgetExpense } | null {
    const value =
      EXPENSE_AMOUNTS.find((a) => a === amount) ??
      (amount > 0 ? Math.round(amount) : 0);
    if (value <= 0) return null;

    let updated: BudgetLine | null = null;
    this.listSignal.update((list) =>
      list.map((b) => {
        if (b.id !== id) return b;
        updated = { ...b, spent: b.spent + value };
        return updated;
      })
    );
    if (!updated) return null;

    const expense: BudgetExpense = {
      id: 'ex-' + Date.now(),
      budgetId: id,
      amount: value,
      note: note.trim(),
      at: new Date().toISOString()
    };
    this.expensesSignal.update((list) => [...list, expense]);
    return { budget: updated, expense };
  }
}
