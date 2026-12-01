export type ChallengeStatus = 'ACTIVE' | 'DONE';

export interface Challenge {
  id: string;
  title: string;
  /** Objectif d'épargne (XOF). */
  targetAmount: number;
  /** Montant déjà épargné (XOF). */
  savedAmount: number;
  /** Durée totale en jours. */
  daysTotal: number;
  /** Jours restants. */
  daysLeft: number;
  status: ChallengeStatus;
  createdAt: string;
}

export interface ChallengeDeposit {
  id: string;
  challengeId: string;
  amount: number;
  at: string;
}

export const TARGET_AMOUNTS = [50_000, 100_000, 200_000, 500_000, 1_000_000];
export const DURATION_DAYS = [7, 14, 30, 60, 90];
export const DEPOSIT_AMOUNTS = [2_500, 5_000, 10_000, 25_000, 50_000, 100_000];

export const INITIAL_CHALLENGES: Challenge[] = [
  {
    id: 'ch-demo-1',
    title: 'Vacances fin d’année',
    targetAmount: 200_000,
    savedAmount: 85_000,
    daysTotal: 60,
    daysLeft: 38,
    status: 'ACTIVE',
    createdAt: '2026-08-20'
  },
  {
    id: 'ch-demo-2',
    title: 'Fonds d’urgence',
    targetAmount: 500_000,
    savedAmount: 500_000,
    daysTotal: 90,
    daysLeft: 0,
    status: 'DONE',
    createdAt: '2026-06-01'
  }
];
