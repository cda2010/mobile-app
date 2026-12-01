export type LoyaltyTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export interface LoyaltyTierDef {
  id: LoyaltyTier;
  label: string;
  minPoints: number;
  icon: string;
  perks: string[];
}

export interface LoyaltyReward {
  id: string;
  title: string;
  description: string;
  cost: number;
  icon: string;
  category: 'cashback' | 'fee' | 'gift' | 'partner';
}

export interface LoyaltyMovement {
  id: string;
  label: string;
  points: number;
  at: string;
  kind: 'earn' | 'redeem';
}

export const TIERS: LoyaltyTierDef[] = [
  {
    id: 'BRONZE',
    label: 'Bronze',
    minPoints: 0,
    icon: 'medal-outline',
    perks: ['1 pt / 1 000 F de paiement', 'Alertes offres']
  },
  {
    id: 'SILVER',
    label: 'Argent',
    minPoints: 2_000,
    icon: 'ribbon-outline',
    perks: ['1,5 pt / 1 000 F', 'Frais transfert réduits']
  },
  {
    id: 'GOLD',
    label: 'Or',
    minPoints: 8_000,
    icon: 'trophy-outline',
    perks: ['2 pts / 1 000 F', 'Cashback mensuel', 'Support prioritaire']
  },
  {
    id: 'PLATINUM',
    label: 'Platine',
    minPoints: 20_000,
    icon: 'diamond-outline',
    perks: ['3 pts / 1 000 F', 'Invitations partenaires', 'Conseiller dédié']
  }
];

export const INITIAL_REWARDS: LoyaltyReward[] = [
  {
    id: 'rw-fee',
    title: 'Transfert sans frais',
    description: '1 transfert wallet gratuit',
    cost: 500,
    icon: 'swap-horizontal-outline',
    category: 'fee'
  },
  {
    id: 'rw-cash-1k',
    title: 'Cashback 1 000 F',
    description: 'Crédité sur votre wallet',
    cost: 1_000,
    icon: 'cash-outline',
    category: 'cashback'
  },
  {
    id: 'rw-cash-5k',
    title: 'Cashback 5 000 F',
    description: 'Crédité sur votre wallet',
    cost: 4_500,
    icon: 'wallet-outline',
    category: 'cashback'
  },
  {
    id: 'rw-airtime',
    title: 'Crédit téléphonique',
    description: '1 000 F de crédit mobile',
    cost: 800,
    icon: 'phone-portrait-outline',
    category: 'partner'
  },
  {
    id: 'rw-bill',
    title: 'Bon facture',
    description: '2 000 F sur une facture SONABEL / ONEA',
    cost: 1_800,
    icon: 'flash-outline',
    category: 'partner'
  },
  {
    id: 'rw-gift',
    title: 'Carte cadeau partenaire',
    description: 'Bon d’achat 10 000 F',
    cost: 9_000,
    icon: 'gift-outline',
    category: 'gift'
  }
];

export const INITIAL_HISTORY: LoyaltyMovement[] = [
  {
    id: 'mv-1',
    label: 'Transfert Orange Money',
    points: 75,
    at: '2026-09-18T14:22:00',
    kind: 'earn'
  },
  {
    id: 'mv-2',
    label: 'Paiement facture SONABEL',
    points: 125,
    at: '2026-09-15T09:10:00',
    kind: 'earn'
  },
  {
    id: 'mv-3',
    label: 'Transfert sans frais',
    points: -500,
    at: '2026-09-10T18:40:00',
    kind: 'redeem'
  },
  {
    id: 'mv-4',
    label: 'Bonus bienvenue',
    points: 1_000,
    at: '2026-08-01T08:00:00',
    kind: 'earn'
  }
];

export const INITIAL_POINTS = 3_450;
