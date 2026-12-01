export interface MerchantProfile {
  name: string;
  tillCode: string;
  todayTotal: number;
}

export interface MerchantPayment {
  id: string;
  payer: string;
  amount: number;
  at: string;
}

export const INITIAL_PROFILE: MerchantProfile = {
  name: 'Boutique Coris Market',
  tillCode: 'CM-7842-QR',
  todayTotal: 127_500
};

export const INITIAL_PAYMENTS: MerchantPayment[] = [
  {
    id: 'mp-1',
    payer: 'Aïcha K.',
    amount: 12_500,
    at: '2026-09-19T10:42:00'
  },
  {
    id: 'mp-2',
    payer: 'Moussa D.',
    amount: 45_000,
    at: '2026-09-19T09:15:00'
  },
  {
    id: 'mp-3',
    payer: 'Fatou S.',
    amount: 8_000,
    at: '2026-09-18T17:30:00'
  },
  {
    id: 'mp-4',
    payer: 'Client anonyme',
    amount: 62_000,
    at: '2026-09-18T14:05:00'
  }
];
