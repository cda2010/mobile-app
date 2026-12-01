export type DepositType = 'CASH' | 'CHEQUE';

export type DepositStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export interface MobileDeposit {
  id: string;
  type: DepositType;
  amount: number;
  status: DepositStatus;
  at: string;
  /** Code retrait agence (espèces uniquement). */
  pickupCode?: string;
}

export const DEPOSIT_AMOUNTS = [10_000, 25_000, 50_000, 100_000, 200_000, 500_000];

export const TYPE_LABELS: Record<DepositType, string> = {
  CASH: 'Espèces',
  CHEQUE: 'Chèque'
};

export const STATUS_LABELS: Record<DepositStatus, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmé',
  REJECTED: 'Rejeté'
};

export const INITIAL_DEPOSITS: MobileDeposit[] = [
  {
    id: 'dep-1',
    type: 'CASH',
    amount: 50_000,
    status: 'CONFIRMED',
    at: '2026-09-15T10:30:00.000Z',
    pickupCode: 'AG-48291'
  },
  {
    id: 'dep-2',
    type: 'CHEQUE',
    amount: 125_000,
    status: 'PENDING',
    at: '2026-09-17T14:12:00.000Z'
  }
];
