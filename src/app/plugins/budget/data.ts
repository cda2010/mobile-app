export type BudgetCategory =
  | 'alimentation'
  | 'transport'
  | 'loisirs'
  | 'factures'
  | 'sante'
  | 'autre';

export interface BudgetLine {
  id: string;
  name: string;
  /** Code `categorie_depense`, le même que la catégorie Insights. */
  category: string;
  /** Plafond mensuel (XOF). */
  limit: number;
  /** Dépenses déjà enregistrées ce mois. */
  spent: number;
  createdAt: string;
}

export interface BudgetExpense {
  id: string;
  budgetId: string;
  amount: number;
  note: string;
  at: string;
}

export const CATEGORY_LABELS: Record<BudgetCategory, string> = {
  alimentation: 'Alimentation',
  transport: 'Transport',
  loisirs: 'Loisirs',
  factures: 'Factures',
  sante: 'Santé',
  autre: 'Autre'
};

export const CATEGORY_ICONS: Record<BudgetCategory, string> = {
  alimentation: 'restaurant-outline',
  transport: 'car-outline',
  loisirs: 'game-controller-outline',
  factures: 'receipt-outline',
  sante: 'medkit-outline',
  autre: 'ellipsis-horizontal-outline'
};

export const LIMIT_AMOUNTS = [25_000, 50_000, 75_000, 100_000, 150_000, 200_000];
export const EXPENSE_AMOUNTS = [1_000, 2_500, 5_000, 10_000, 25_000, 50_000];

export const INITIAL_BUDGETS: BudgetLine[] = [
  {
    id: 'bg-demo-1',
    name: 'Courses',
    category: 'alimentation',
    limit: 100_000,
    spent: 42_500,
    createdAt: '2026-09-01'
  },
  {
    id: 'bg-demo-2',
    name: 'Transport',
    category: 'transport',
    limit: 50_000,
    spent: 18_000,
    createdAt: '2026-09-01'
  },
  {
    id: 'bg-demo-3',
    name: 'Loisirs',
    category: 'loisirs',
    limit: 40_000,
    spent: 35_000,
    createdAt: '2026-09-01'
  }
];
