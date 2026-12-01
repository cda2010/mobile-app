export type SubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED';

export type SubscriptionFrequency = 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY';

export interface Subscription {
  id: string;
  label: string;
  amount: number;
  frequency: SubscriptionFrequency;
  nextDebit: string;
  status: SubscriptionStatus;
  merchant: string;
}

export const FREQUENCY_LABELS: Record<SubscriptionFrequency, string> = {
  WEEKLY: 'Hebdomadaire',
  MONTHLY: 'Mensuelle',
  QUARTERLY: 'Trimestrielle',
  YEARLY: 'Annuelle'
};

export type SubscriptionFilter = 'ALL' | SubscriptionStatus;

export const INITIAL_SUBSCRIPTIONS: Subscription[] = [
  {
    id: 'sub-demo-1',
    label: 'Netflix Premium',
    amount: 12_500,
    frequency: 'MONTHLY',
    nextDebit: '2026-10-05',
    status: 'ACTIVE',
    merchant: 'Netflix'
  },
  {
    id: 'sub-demo-2',
    label: 'Spotify Famille',
    amount: 8_500,
    frequency: 'MONTHLY',
    nextDebit: '2026-10-12',
    status: 'ACTIVE',
    merchant: 'Spotify'
  },
  {
    id: 'sub-demo-3',
    label: 'Assurance auto',
    amount: 45_000,
    frequency: 'QUARTERLY',
    nextDebit: '2026-12-01',
    status: 'PAUSED',
    merchant: 'AXA Assurances'
  },
  {
    id: 'sub-demo-4',
    label: 'Salle de sport',
    amount: 15_000,
    frequency: 'MONTHLY',
    nextDebit: '2026-09-01',
    status: 'CANCELLED',
    merchant: 'FitClub'
  }
];
