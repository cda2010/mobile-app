export type MoneyRequestStatus = 'PENDING' | 'PAID' | 'CANCELLED';

export interface MoneyRequest {
  id: string;
  label: string;
  amount: number;
  status: MoneyRequestStatus;
  createdAt: string;
  note?: string;
}

export const REQUEST_AMOUNTS = [5_000, 10_000, 25_000, 50_000, 100_000, 200_000];

export const INITIAL_REQUESTS: MoneyRequest[] = [
  {
    id: 'req-demo-1',
    label: 'Part restaurant',
    amount: 15_000,
    status: 'PENDING',
    createdAt: '2026-09-17T14:30:00.000Z',
    note: 'Dimanche dernier au Maquis'
  },
  {
    id: 'req-demo-2',
    label: 'Cotisation groupe',
    amount: 25_000,
    status: 'PAID',
    createdAt: '2026-09-10T09:15:00.000Z'
  },
  {
    id: 'req-demo-3',
    label: 'Prêt taxi',
    amount: 3_500,
    status: 'CANCELLED',
    createdAt: '2026-09-05T18:00:00.000Z',
    note: 'Annulé — remboursé en espèces'
  }
];
