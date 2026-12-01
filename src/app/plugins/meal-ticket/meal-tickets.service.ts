import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_MEAL_CARDS,
  INITIAL_MEAL_TX,
  type MealCard,
  type MealTx
} from './data';

/** État runtime tickets restaurant (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class MealTicketsService {
  private readonly cardsSignal = signal<MealCard[]>([...INITIAL_MEAL_CARDS]);
  private readonly txsSignal = signal<MealTx[]>([...INITIAL_MEAL_TX]);
  private readonly selectedId = signal<string | null>(INITIAL_MEAL_CARDS[0]?.id ?? null);

  readonly cards = this.cardsSignal.asReadonly();
  readonly txs = this.txsSignal.asReadonly();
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
    if (this.cardsSignal().some((c) => c.id === id)) this.selectedId.set(id);
  }

  add(input: { label: string; issuer: string }): MealCard {
    const card: MealCard = {
      id: 'mc-' + Date.now(),
      label: input.label.trim() || 'Nouveau ticket',
      last4: String(1000 + Math.floor(Math.random() * 9000)),
      balance: 0,
      dailyLeft: 5000,
      issuer: input.issuer,
      status: 'active'
    };
    this.cardsSignal.update((list) => [...list, card]);
    this.selectedId.set(card.id);
    return card;
  }

  /** Crédit employeur / recharge. */
  topUp(cardId: string, amount: number): MealCard | null {
    if (amount <= 0) return null;
    let updated: MealCard | null = null;
    this.cardsSignal.update((list) =>
      list.map((c) => {
        if (c.id !== cardId) return c;
        updated = { ...c, balance: c.balance + amount };
        return updated;
      })
    );
    return updated;
  }

  /**
   * Paiement chez un commerçant.
   * Respecte solde + plafond journalier.
   */
  pay(cardId: string, amount: number, merchant: string): MealCard | null {
    const card = this.cardsSignal().find((c) => c.id === cardId);
    if (!card || amount <= 0) return null;
    if (card.balance < amount || card.dailyLeft < amount) return null;

    let updated: MealCard | null = null;
    this.cardsSignal.update((list) =>
      list.map((c) => {
        if (c.id !== cardId) return c;
        updated = {
          ...c,
          balance: c.balance - amount,
          dailyLeft: c.dailyLeft - amount
        };
        return updated;
      })
    );

    this.txsSignal.update((txs) => [
      {
        id: 'mtx-' + Date.now(),
        merchant,
        amount,
        when: 'À l’instant',
        cardId
      },
      ...txs
    ]);

    return updated;
  }
}
