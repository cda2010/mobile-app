import { Injectable, inject, signal } from '@angular/core';
import { Payment2ApiClient } from '../api/payment2-api.client';

/** Ligne du catalogue `categorie_depense`. Le code est le lien Budget ↔ Insights. */
export interface CategorieDepense {
  code: string;
  label: string;
  icon: string;
  priority: number;
}

/** Même jeu que la migration V3, utilisé tant que divers n'a pas répondu. */
const FALLBACK: CategorieDepense[] = [
  { code: 'alimentation', label: 'Alimentation', icon: 'restaurant-outline', priority: 10 },
  { code: 'transport', label: 'Transport', icon: 'car-outline', priority: 20 },
  { code: 'loisirs', label: 'Loisirs', icon: 'game-controller-outline', priority: 30 },
  { code: 'factures', label: 'Factures', icon: 'receipt-outline', priority: 40 },
  { code: 'sante', label: 'Santé', icon: 'medkit-outline', priority: 50 },
  { code: 'autre', label: 'Autre', icon: 'ellipsis-horizontal-outline', priority: 90 }
];

@Injectable({ providedIn: 'root' })
export class CategorieDepenseService {
  private readonly api = inject(Payment2ApiClient);
  private readonly categoriesSignal = signal<CategorieDepense[]>(FALLBACK);

  readonly categories = this.categoriesSignal.asReadonly();

  constructor() {
    this.api.listCategoriesDepense().subscribe({
      next: (rows) => {
        if (!rows?.length) return;
        this.categoriesSignal.set([...rows].sort((a, b) => a.priority - b.priority));
      },
      error: () => undefined
    });
  }

  label(code: string): string {
    return this.categoriesSignal().find((c) => c.code === code)?.label ?? code;
  }

  icon(code: string): string {
    return this.categoriesSignal().find((c) => c.code === code)?.icon ?? 'ellipsis-horizontal-outline';
  }
}
