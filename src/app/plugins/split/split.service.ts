import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_SPLITS,
  type SplitBill,
  type SplitParticipant,
  type SplitStatus
} from './data';

/** État runtime des partages de frais (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class SplitService {
  private readonly listSignal = signal<SplitBill[]>(
    INITIAL_SPLITS.map((s) => ({
      ...s,
      participants: s.participants.map((p) => ({ ...p }))
    }))
  );
  private readonly selectedId = signal<string | null>(INITIAL_SPLITS[0]?.id ?? null);

  readonly list = this.listSignal.asReadonly();

  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((s) => s.id === id) ?? list[0] ?? null;
  });

  readonly count = computed(() => this.listSignal().length);

  select(id: string): void {
    if (this.listSignal().some((s) => s.id === id)) {
      this.selectedId.set(id);
    }
  }

  paidAmount(split: SplitBill): number {
    return split.participants.filter((p) => p.paid).reduce((sum, p) => sum + p.amount, 0);
  }

  progress(split: SplitBill): number {
    if (split.totalAmount <= 0) return 0;
    return Math.min(100, Math.round((this.paidAmount(split) / split.totalAmount) * 100));
  }

  paidCount(split: SplitBill): number {
    return split.participants.filter((p) => p.paid).length;
  }

  create(input: {
    title: string;
    totalAmount: number;
    participantNames: string[];
  }): SplitBill {
    const names =
      input.participantNames.length >= 2
        ? input.participantNames
        : ['Moi', 'Participant 2'];
    const count = names.length;
    const base = Math.floor(input.totalAmount / count);
    let remainder = input.totalAmount - base * count;

    const participants: SplitParticipant[] = names.map((name, i) => {
      const extra = remainder > 0 ? 1 : 0;
      if (extra) remainder -= 1;
      return {
        name: name.trim() || `Participant ${i + 1}`,
        amount: base + extra,
        paid: i === 0
      };
    });

    const split: SplitBill = {
      id: 'split-' + Date.now(),
      title: input.title.trim() || 'Partage',
      totalAmount: Math.max(1_000, Math.round(input.totalAmount)),
      participants,
      status: 'OPEN',
      createdAt: new Date().toISOString()
    };
    this.listSignal.update((list) => [split, ...list]);
    this.selectedId.set(split.id);
    return split;
  }

  togglePaid(splitId: string, participantIndex: number): SplitBill | null {
    let updated: SplitBill | null = null;
    this.listSignal.update((list) =>
      list.map((s) => {
        if (s.id !== splitId) return s;
        const participants = s.participants.map((p, i) =>
          i === participantIndex ? { ...p, paid: !p.paid } : p
        );
        const allPaid = participants.every((p) => p.paid);
        updated = {
          ...s,
          participants,
          status: (allPaid ? 'SETTLED' : 'OPEN') as SplitStatus
        };
        return updated;
      })
    );
    return updated;
  }

  statusLabel(status: SplitStatus): string {
    return status === 'SETTLED' ? 'Réglé' : 'En cours';
  }
}
