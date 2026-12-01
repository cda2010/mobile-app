export type SplitStatus = 'OPEN' | 'SETTLED';

export interface SplitParticipant {
  name: string;
  amount: number;
  paid: boolean;
}

export interface SplitBill {
  id: string;
  title: string;
  totalAmount: number;
  participants: SplitParticipant[];
  status: SplitStatus;
  createdAt: string;
}

export const SPLIT_AMOUNTS = [10_000, 25_000, 50_000, 75_000, 100_000, 150_000];
export const PEOPLE_COUNTS = [2, 3, 4, 5, 6];

export const INITIAL_SPLITS: SplitBill[] = [
  {
    id: 'split-demo-1',
    title: 'Dîner entre amis',
    totalAmount: 45_000,
    status: 'OPEN',
    createdAt: '2026-09-16T20:00:00.000Z',
    participants: [
      { name: 'Moi', amount: 11_250, paid: true },
      { name: 'Awa', amount: 11_250, paid: false },
      { name: 'Kofi', amount: 11_250, paid: false },
      { name: 'Fatou', amount: 11_250, paid: true }
    ]
  },
  {
    id: 'split-demo-2',
    title: 'Location voiture',
    totalAmount: 120_000,
    status: 'SETTLED',
    createdAt: '2026-09-01T10:00:00.000Z',
    participants: [
      { name: 'Moi', amount: 40_000, paid: true },
      { name: 'Jean', amount: 40_000, paid: true },
      { name: 'Marie', amount: 40_000, paid: true }
    ]
  }
];
