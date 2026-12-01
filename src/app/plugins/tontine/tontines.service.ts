import { Injectable, computed, signal } from '@angular/core';
import {
  CONTRIBUTION_AMOUNTS,
  INITIAL_TONTINES,
  type Tontine,
  type TontineFrequency
} from './data';

/** État runtime des tontines (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class TontinesService {
  private readonly listSignal = signal<Tontine[]>(
    INITIAL_TONTINES.map((t) => ({ ...t, members: t.members.map((m) => ({ ...m })) }))
  );
  private readonly selectedId = signal<string | null>(INITIAL_TONTINES[0]?.id ?? null);

  readonly list = this.listSignal.asReadonly();
  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((t) => t.id === id) ?? list[0] ?? null;
  });
  readonly count = computed(() => this.listSignal().length);

  pot(t: Tontine): number {
    return t.contribution * t.members.length;
  }

  paidCount(t: Tontine): number {
    return t.members.filter((m) => m.paid).length;
  }

  nextBeneficiary(t: Tontine): string {
    return t.members[t.nextBeneficiaryIndex]?.name ?? '—';
  }

  isSelected(id: string): boolean {
    return this.selected()?.id === id;
  }

  select(id: string): void {
    if (this.listSignal().some((t) => t.id === id)) this.selectedId.set(id);
  }

  create(input: {
    name: string;
    contribution: number;
    frequency: TontineFrequency;
    seats: number;
  }): Tontine {
    const seats = Math.min(12, Math.max(3, input.seats));
    const contribution =
      CONTRIBUTION_AMOUNTS.find((a) => a === input.contribution) ?? CONTRIBUTION_AMOUNTS[1];
    const code =
      'TONT-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const tontine: Tontine = {
      id: 'tn-' + Date.now(),
      name: input.name.trim() || 'Ma tontine',
      contribution,
      frequency: input.frequency,
      round: 1,
      totalRounds: seats,
      inviteCode: code,
      nextBeneficiaryIndex: 0,
      myPaid: false,
      role: 'admin',
      members: [
        { id: 'm-you', name: 'Vous', ini: 'VO', paid: false, turn: 1 },
        ...Array.from({ length: seats - 1 }, (_, i) => ({
          id: 'm-slot-' + (i + 2),
          name: 'Place libre',
          ini: '·',
          paid: false,
          turn: i + 2
        }))
      ]
    };
    this.listSignal.update((list) => [...list, tontine]);
    this.selectedId.set(tontine.id);
    return tontine;
  }

  join(code: string): Tontine | null {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return null;
    const existing = this.listSignal().find((t) => t.inviteCode === normalized);
    if (existing) {
      this.selectedId.set(existing.id);
      return existing;
    }
    // Démo : créer une tontine « rejointe » si le code est inconnu mais valide.
    if (normalized.length < 4) return null;
    const joined: Tontine = {
      id: 'tn-join-' + Date.now(),
      name: 'Tontine ' + normalized.slice(-4),
      contribution: 10000,
      frequency: 'Mensuelle',
      round: 1,
      totalRounds: 5,
      inviteCode: normalized,
      nextBeneficiaryIndex: 0,
      myPaid: false,
      role: 'member',
      members: [
        { id: 'm1', name: 'Organisateur', ini: 'OR', paid: true, turn: 1 },
        { id: 'm2', name: 'Vous', ini: 'VO', paid: false, turn: 2 },
        { id: 'm3', name: 'Membre 3', ini: 'M3', paid: false, turn: 3 },
        { id: 'm4', name: 'Membre 4', ini: 'M4', paid: false, turn: 4 },
        { id: 'm5', name: 'Membre 5', ini: 'M5', paid: false, turn: 5 }
      ]
    };
    this.listSignal.update((list) => [...list, joined]);
    this.selectedId.set(joined.id);
    return joined;
  }

  payContribution(tontineId: string): Tontine | null {
    let updated: Tontine | null = null;
    this.listSignal.update((list) =>
      list.map((t) => {
        if (t.id !== tontineId || t.myPaid) return t;
        updated = {
          ...t,
          myPaid: true,
          members: t.members.map((m) =>
            m.name === 'Vous' ? { ...m, paid: true } : m
          )
        };
        return updated;
      })
    );
    return updated;
  }
}
