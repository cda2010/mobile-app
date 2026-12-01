import { Injectable, computed, signal } from '@angular/core';
import {
  CATEGORY_LABELS,
  DEMO_OFFERS,
  type MarketOffer,
  type MarketPurchase,
  type OfferCategory
} from './data';

/** État runtime marketplace (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class MarketplaceService {
  private readonly offersSignal = signal<MarketOffer[]>(DEMO_OFFERS.map((o) => ({ ...o })));
  private readonly purchasesSignal = signal<MarketPurchase[]>([]);
  private readonly favoritesSignal = signal<Set<string>>(new Set());
  private readonly selectedId = signal<string | null>(null);
  private readonly categoryFilter = signal<OfferCategory | 'all'>('all');

  readonly offers = this.offersSignal.asReadonly();
  readonly purchases = this.purchasesSignal.asReadonly();
  readonly category = this.categoryFilter.asReadonly();

  readonly filtered = computed(() => {
    const cat = this.categoryFilter();
    const list = this.offersSignal();
    if (cat === 'all') return list;
    return list.filter((o) => o.category === cat);
  });

  readonly selected = computed(() => {
    const id = this.selectedId();
    return this.offersSignal().find((o) => o.id === id) ?? null;
  });

  readonly count = computed(() => this.filtered().length);
  readonly purchaseCount = computed(() => this.purchasesSignal().length);

  readonly favoriteIds = computed(() => this.favoritesSignal());

  categoryLabel(cat: OfferCategory | 'all'): string {
    if (cat === 'all') return 'Tout';
    return CATEGORY_LABELS[cat];
  }

  setCategory(cat: OfferCategory | 'all'): void {
    this.categoryFilter.set(cat);
  }

  select(id: string): void {
    this.selectedId.set(id);
  }

  isFavorite(id: string): boolean {
    return this.favoritesSignal().has(id);
  }

  toggleFavorite(id: string): void {
    this.favoritesSignal.update((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /** Achat démo — ajoute une ligne d’historique. */
  purchase(id: string): MarketPurchase | null {
    const offer = this.offersSignal().find((o) => o.id === id);
    if (!offer) return null;
    const row: MarketPurchase = {
      id: 'buy-' + Date.now(),
      offerId: offer.id,
      title: offer.title,
      merchant: offer.merchant,
      amount: offer.price,
      at: new Date().toISOString()
    };
    this.purchasesSignal.update((list) => [row, ...list]);
    return row;
  }
}
