import { Injectable, computed, signal } from '@angular/core';
import { INITIAL_CARDS, type CardLine, type CardStatus } from './data';

/** État runtime des cartes (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class CardsService {
  private readonly listSignal = signal<CardLine[]>(
    INITIAL_CARDS.map((c) => ({ ...c }))
  );
  private readonly selectedId = signal<string | null>(INITIAL_CARDS[0]?.id ?? null);

  readonly list = this.listSignal.asReadonly();

  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((c) => c.id === id) ?? list[0] ?? null;
  });

  readonly count = computed(() => this.listSignal().length);

  readonly activeCount = computed(
    () => this.listSignal().filter((c) => c.status === 'ACTIVE').length
  );

  select(id: string): void {
    if (this.listSignal().some((c) => c.id === id)) {
      this.selectedId.set(id);
    }
  }

  getById(id: string): CardLine | null {
    return this.listSignal().find((c) => c.id === id) ?? null;
  }

  setStatus(id: string, status: CardStatus): CardLine | null {
    let updated: CardLine | null = null;
    this.listSignal.update((list) =>
      list.map((c) => {
        if (c.id !== id) return c;
        updated = { ...c, status };
        return updated;
      })
    );
    return updated;
  }

  toggleFrozen(id: string): CardLine | null {
    const card = this.getById(id);
    if (!card || card.status === 'EXPIRED') return null;
    const next: CardStatus = card.status === 'FROZEN' ? 'ACTIVE' : 'FROZEN';
    return this.setStatus(id, next);
  }

  requestRenew(id: string): boolean {
    const card = this.getById(id);
    return card != null && card.status !== 'EXPIRED';
  }
}
