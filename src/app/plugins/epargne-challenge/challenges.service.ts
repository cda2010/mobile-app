import { Injectable, computed, signal } from '@angular/core';
import {
  DEPOSIT_AMOUNTS,
  INITIAL_CHALLENGES,
  type Challenge,
  type ChallengeDeposit,
  type ChallengeStatus
} from './data';

/** État runtime des défis épargne (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class ChallengesService {
  private readonly listSignal = signal<Challenge[]>(
    INITIAL_CHALLENGES.map((c) => ({ ...c }))
  );
  private readonly depositsSignal = signal<ChallengeDeposit[]>([]);
  private readonly selectedId = signal<string | null>(INITIAL_CHALLENGES[0]?.id ?? null);

  readonly list = this.listSignal.asReadonly();
  readonly deposits = this.depositsSignal.asReadonly();

  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((c) => c.id === id) ?? list[0] ?? null;
  });

  readonly count = computed(() => this.listSignal().length);

  readonly activeCount = computed(
    () => this.listSignal().filter((c) => c.status === 'ACTIVE').length
  );

  readonly totalSaved = computed(() =>
    this.listSignal().reduce((sum, c) => sum + c.savedAmount, 0)
  );

  progress(c: Challenge): number {
    if (c.targetAmount <= 0) return 0;
    return Math.min(100, Math.round((c.savedAmount / c.targetAmount) * 100));
  }

  remaining(c: Challenge): number {
    return Math.max(0, c.targetAmount - c.savedAmount);
  }

  isComplete(c: Challenge): boolean {
    return c.savedAmount >= c.targetAmount;
  }

  select(id: string): void {
    if (this.listSignal().some((c) => c.id === id)) {
      this.selectedId.set(id);
    }
  }

  depositsFor(challengeId: string): ChallengeDeposit[] {
    return this.depositsSignal()
      .filter((d) => d.challengeId === challengeId)
      .slice()
      .reverse();
  }

  create(input: { title: string; targetAmount: number; daysTotal: number }): Challenge {
    const challenge: Challenge = {
      id: 'ch-' + Date.now(),
      title: input.title.trim() || 'Mon défi',
      targetAmount: Math.max(10_000, input.targetAmount || 100_000),
      savedAmount: 0,
      daysTotal: Math.max(1, input.daysTotal || 30),
      daysLeft: Math.max(1, input.daysTotal || 30),
      status: 'ACTIVE',
      createdAt: new Date().toISOString().slice(0, 10)
    };
    this.listSignal.update((list) => [...list, challenge]);
    this.selectedId.set(challenge.id);
    return challenge;
  }

  addDeposit(
    id: string,
    amount: number
  ): { challenge: Challenge; deposit: ChallengeDeposit; completed: boolean } | null {
    const value =
      DEPOSIT_AMOUNTS.find((a) => a === amount) ??
      (amount > 0 ? Math.round(amount) : 0);
    if (value <= 0) return null;

    let updated: Challenge | null = null;
    this.listSignal.update((list) =>
      list.map((c) => {
        if (c.id !== id || c.status !== 'ACTIVE') return c;
        const savedAmount = c.savedAmount + value;
        const status: ChallengeStatus = savedAmount >= c.targetAmount ? 'DONE' : 'ACTIVE';
        updated = {
          ...c,
          savedAmount,
          status,
          daysLeft: status === 'DONE' ? 0 : c.daysLeft
        };
        return updated;
      })
    );
    if (!updated) return null;

    const challenge: Challenge = updated;
    const deposit: ChallengeDeposit = {
      id: 'dp-' + Date.now(),
      challengeId: id,
      amount: value,
      at: new Date().toISOString()
    };
    this.depositsSignal.update((list) => [...list, deposit]);
    return {
      challenge,
      deposit,
      completed: challenge.status === 'DONE'
    };
  }
}
