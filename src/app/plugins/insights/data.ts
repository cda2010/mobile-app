export interface CategorySpend {
  id: string;
  label: string;
  amount: number;
  icon: string;
}

export interface MerchantExpense {
  id: string;
  name: string;
  amount: number;
  categoryId: string;
}

export const MONTH_LABEL = 'Septembre 2026';

export const CATEGORY_SPEND: CategorySpend[] = [
  { id: 'alimentation', label: 'Alimentation', amount: 142_500, icon: 'restaurant-outline' },
  { id: 'transport', label: 'Transport', amount: 68_000, icon: 'car-outline' },
  { id: 'loisirs', label: 'Loisirs', amount: 45_000, icon: 'game-controller-outline' },
  { id: 'factures', label: 'Factures', amount: 89_000, icon: 'receipt-outline' },
  { id: 'sante', label: 'Santé', amount: 22_000, icon: 'medkit-outline' }
];

export const TOP_MERCHANTS: MerchantExpense[] = [
  { id: 'm1', name: 'Carrefour Market', amount: 48_500, categoryId: 'alimentation' },
  { id: 'm2', name: 'Total Energies', amount: 35_000, categoryId: 'transport' },
  { id: 'm3', name: 'Canal+', amount: 25_000, categoryId: 'factures' },
  { id: 'm4', name: 'Maquis Le Palmier', amount: 18_500, categoryId: 'loisirs' },
  { id: 'm5', name: 'Pharmacie du Plateau', amount: 12_000, categoryId: 'sante' }
];

/** Total dépenses mois courant (mock). */
export const CURRENT_MONTH_TOTAL = CATEGORY_SPEND.reduce((s, c) => s + c.amount, 0);

/** Total mois précédent (mock) — pour calculer la variation %. */
export const PREVIOUS_MONTH_TOTAL = 342_000;
