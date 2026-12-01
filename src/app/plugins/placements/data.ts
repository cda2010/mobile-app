export type FundRisk = 'faible' | 'modere' | 'eleve';

export interface InvestmentFund {
  id: string;
  name: string;
  risk: FundRisk;
  ytdReturn: number;
  minAmount: number;
  description: string;
  icon: string;
}

export interface FundSubscription {
  id: string;
  fundId: string;
  fundName: string;
  amount: number;
  subscribedAt: string;
}

export const RISK_LABELS: Record<FundRisk, string> = {
  faible: 'Faible',
  modere: 'Modéré',
  eleve: 'Élevé'
};

export const RISK_COLORS: Record<FundRisk, string> = {
  faible: 'ok',
  modere: 'warn',
  eleve: 'high'
};

export const AMOUNT_PRESETS = [25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];

export const DEMO_FUNDS: InvestmentFund[] = [
  {
    id: 'fnd-mone',
    name: 'OPCVM Monétaire Plus',
    risk: 'faible',
    ytdReturn: 4.2,
    minAmount: 25_000,
    description: 'Liquidité et stabilité — horizon court terme.',
    icon: 'shield-checkmark-outline'
  },
  {
    id: 'fnd-equi',
    name: 'OPCVM Actions UEMOA',
    risk: 'eleve',
    ytdReturn: 12.8,
    minAmount: 100_000,
    description: 'Exposition actions régionales — horizon long terme.',
    icon: 'trending-up-outline'
  },
  {
    id: 'fnd-balance',
    name: 'OPCVM Équilibré Coris',
    risk: 'modere',
    ytdReturn: 7.5,
    minAmount: 50_000,
    description: 'Mix obligations et actions — profil modéré.',
    icon: 'pie-chart-outline'
  },
  {
    id: 'fnd-oblig',
    name: 'OPCVM Obligations FCFA',
    risk: 'faible',
    ytdReturn: 5.6,
    minAmount: 50_000,
    description: 'Titres de créance en zone UEMOA.',
    icon: 'document-text-outline'
  }
];
