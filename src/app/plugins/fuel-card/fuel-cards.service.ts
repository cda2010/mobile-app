import { Injectable, computed, signal } from '@angular/core';
import { FuelCard, INITIAL_FUEL_CARDS } from './data';

/** État runtime des cartes carburant (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class FuelCardsService {
  private readonly cardsSignal = signal<FuelCard[]>([...INITIAL_FUEL_CARDS]);
  private readonly selectedId = signal<string | null>(INITIAL_FUEL_CARDS[0]?.id ?? null);

  readonly cards = this.cardsSignal.asReadonly();
  readonly selected = computed(() => {
    const list = this.cardsSignal();
    const id = this.selectedId();
    return list.find((c) => c.id === id) ?? list[0] ?? null;
  });
  readonly count = computed(() => this.cardsSignal().length);
  readonly totalBalance = computed(() =>
    this.cardsSignal().reduce((sum, c) => sum + c.balance, 0)
  );

  isSelected(id: string): boolean {
    return this.selected()?.id === id;
  }

  select(id: string): void {
    if (this.cardsSignal().some((c) => c.id === id)) {
      this.selectedId.set(id);
    }
  }

  add(input: { label: string; network: string; plate?: string }): FuelCard {
    const card: FuelCard = {
      id: 'fc-' + Date.now(),
      label: input.label.trim() || 'Nouvelle carte',
      last4: String(1000 + Math.floor(Math.random() * 9000)),
      balance: 0,
      network: input.network,
      plate: input.plate?.trim() || undefined,
      status: 'active'
    };
    this.cardsSignal.update((list) => [...list, card]);
    this.selectedId.set(card.id);
    return card;
  }

  recharge(cardId: string, amount: number): FuelCard | null {
    if (amount <= 0) return null;
    let updated: FuelCard | null = null;
    this.cardsSignal.update((list) =>
      list.map((c) => {
        if (c.id !== cardId) return c;
        updated = { ...c, balance: c.balance + amount };
        return updated;
      })
    );
    return updated;
  }

  /** Débite le solde pour un voucher ; retourne false si insuffisant. */
  debit(cardId: string, amount: number): boolean {
    const card = this.cardsSignal().find((c) => c.id === cardId);
    if (!card || card.balance < amount || amount <= 0) return false;
    this.cardsSignal.update((list) =>
      list.map((c) => (c.id === cardId ? { ...c, balance: c.balance - amount } : c))
    );
    return true;
  }
}
