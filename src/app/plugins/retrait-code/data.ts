export type WithdrawalCodeStatus = 'ACTIVE' | 'USED' | 'EXPIRED';

export interface WithdrawalCode {
  id: string;
  amount: number;
  code: string;
  expiresAt: string;
  status: WithdrawalCodeStatus;
}

export const WITHDRAWAL_AMOUNTS = [5_000, 10_000, 20_000, 50_000, 100_000, 200_000];

export const STATUS_LABELS: Record<WithdrawalCodeStatus, string> = {
  ACTIVE: 'Actif',
  USED: 'Utilisé',
  EXPIRED: 'Expiré'
};

/** Durée de validité d’un code (minutes). */
export const CODE_TTL_MINUTES = 15;

export const INITIAL_CODES: WithdrawalCode[] = [
  {
    id: 'wc-demo-1',
    amount: 20_000,
    code: '847291',
    expiresAt: new Date(Date.now() + 8 * 60_000).toISOString(),
    status: 'ACTIVE'
  }
];
