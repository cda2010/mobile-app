export interface CreditPersoOffer {
  id: string;
  label: string;
  rate: number;
  maxAmount: number;
  maxMonths: number;
  icon: string;
}

export interface CreditPersoRequest {
  id: string;
  amount: number;
  months: number;
  rate: number;
  monthlyPayment: number;
  purpose: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

export const DEFAULT_RATE = 8.5;
export const AMOUNT_PRESETS = [500_000, 1_000_000, 2_000_000, 3_000_000, 5_000_000];
export const MONTH_PRESETS = [12, 24, 36, 48, 60];

export const DEMO_OFFERS: CreditPersoOffer[] = [
  {
    id: 'cp-classic',
    label: 'Crédit classique',
    rate: 8.5,
    maxAmount: 5_000_000,
    maxMonths: 60,
    icon: 'cash-outline'
  },
  {
    id: 'cp-express',
    label: 'Crédit express',
    rate: 9.2,
    maxAmount: 2_000_000,
    maxMonths: 36,
    icon: 'flash-outline'
  },
  {
    id: 'cp-pro',
    label: 'Crédit professionnel',
    rate: 7.8,
    maxAmount: 10_000_000,
    maxMonths: 84,
    icon: 'briefcase-outline'
  }
];

export const PURPOSES = [
  'Projet personnel',
  'Équipement',
  'Formation',
  'Travaux',
  'Autre'
];
