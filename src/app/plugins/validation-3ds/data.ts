export type AuthStatus = 'PENDING' | 'APPROVED' | 'DECLINED';

export interface PendingAuth {
  id: string;
  merchant: string;
  amount: number;
  channel: string;
  at: string;
  status: AuthStatus;
}

export const STATUS_LABELS: Record<AuthStatus, string> = {
  PENDING: 'En attente',
  APPROVED: 'Approuvé',
  DECLINED: 'Refusé'
};

export const INITIAL_AUTHS: PendingAuth[] = [
  {
    id: 'auth-1',
    merchant: 'Amazon.fr',
    amount: 45_900,
    channel: 'E-commerce',
    at: new Date(Date.now() - 3 * 60_000).toISOString(),
    status: 'PENDING'
  },
  {
    id: 'auth-2',
    merchant: 'Uber Eats',
    amount: 8_500,
    channel: 'Application mobile',
    at: new Date(Date.now() - 12 * 60_000).toISOString(),
    status: 'PENDING'
  },
  {
    id: 'auth-3',
    merchant: 'Booking.com',
    amount: 125_000,
    channel: 'E-commerce',
    at: new Date(Date.now() - 45 * 60_000).toISOString(),
    status: 'APPROVED'
  }
];
