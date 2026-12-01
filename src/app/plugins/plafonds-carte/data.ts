export interface ChannelLimits {
  atm: number;
  pos: number;
  ecommerce: number;
  dailyTotal: number;
}

export type LimitChannel = keyof ChannelLimits;

export const CHANNEL_LABELS: Record<LimitChannel, string> = {
  atm: 'Retrait DAB',
  pos: 'Paiement TPE',
  ecommerce: 'E-commerce',
  dailyTotal: 'Plafond journalier'
};

export const CHANNEL_HINTS: Record<LimitChannel, string> = {
  atm: 'Retraits aux distributeurs automatiques',
  pos: 'Paiements en magasin (TPE)',
  ecommerce: 'Achats en ligne et abonnements',
  dailyTotal: 'Somme maximale sur 24 h (tous canaux)'
};

export const LIMIT_AMOUNTS = [25_000, 50_000, 100_000, 150_000, 200_000, 500_000];

export const INITIAL_LIMITS: ChannelLimits = {
  atm: 100_000,
  pos: 200_000,
  ecommerce: 150_000,
  dailyTotal: 500_000
};
