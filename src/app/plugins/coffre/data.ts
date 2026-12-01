export type CoffreGoal = 'voyage' | 'projet' | 'urgence' | 'autre';

export interface Coffre {
  id: string;
  name: string;
  balance: number;
  target: number;
  goal: CoffreGoal;
  locked: boolean;
  createdAt: string;
}

export const GOAL_LABELS: Record<CoffreGoal, string> = {
  voyage: 'Voyage',
  projet: 'Projet',
  urgence: 'Urgence',
  autre: 'Autre'
};

export const DEPOSIT_AMOUNTS = [5_000, 10_000, 25_000, 50_000, 100_000];

export const INITIAL_COFFRES: Coffre[] = [
  {
    id: 'cf-demo-1',
    name: 'Vacances 2026',
    balance: 125_000,
    target: 500_000,
    goal: 'voyage',
    locked: false,
    createdAt: '2026-01-12'
  },
  {
    id: 'cf-demo-2',
    name: 'Fonds d’urgence',
    balance: 80_000,
    target: 200_000,
    goal: 'urgence',
    locked: true,
    createdAt: '2025-11-03'
  }
];
