export type OfferCategory = 'shopping' | 'food' | 'travel' | 'utilities';

export interface MarketOffer {
  id: string;
  title: string;
  merchant: string;
  category: OfferCategory;
  price: number;
  /** Prix barré optionnel (promo). */
  wasPrice?: number;
  badge?: string;
  description: string;
  icon: string;
}

export interface MarketPurchase {
  id: string;
  offerId: string;
  title: string;
  merchant: string;
  amount: number;
  at: string;
}

export const CATEGORY_LABELS: Record<OfferCategory, string> = {
  shopping: 'Shopping',
  food: 'Food',
  travel: 'Voyage',
  utilities: 'Utilités'
};

export const CATEGORY_ICONS: Record<OfferCategory, string> = {
  shopping: 'bag-handle-outline',
  food: 'restaurant-outline',
  travel: 'airplane-outline',
  utilities: 'flash-outline'
};

export const DEMO_OFFERS: MarketOffer[] = [
  {
    id: 'off-jumia',
    title: 'Bon d’achat Jumia 5 000 F',
    merchant: 'Jumia',
    category: 'shopping',
    price: 4_500,
    wasPrice: 5_000,
    badge: '-10 %',
    description: 'Valable 30 jours sur jumia.bf — électronique et mode.',
    icon: 'bag-handle-outline'
  },
  {
    id: 'off-canal',
    title: '1 mois Canal+ Essentiel',
    merchant: 'Canal+',
    category: 'utilities',
    price: 9_000,
    badge: 'Populaire',
    description: 'Abonnement TV payé depuis votre wallet Coris Money.',
    icon: 'tv-outline'
  },
  {
    id: 'off-cafe',
    title: 'Menu déjeuner Café Ouaga',
    merchant: 'Café Ouaga',
    category: 'food',
    price: 3_500,
    description: 'Plat du jour + boisson — à présenter en caisse (QR).',
    icon: 'restaurant-outline'
  },
  {
    id: 'off-hotel',
    title: 'Nuit d’hôtel -15 %',
    merchant: 'Azalaï Hotels',
    category: 'travel',
    price: 42_500,
    wasPrice: 50_000,
    badge: '-15 %',
    description: 'Une nuit en chambre standard, sous réserve de disponibilité.',
    icon: 'bed-outline'
  },
  {
    id: 'off-sonabel',
    title: 'Recharge SONABEL 10 000 F',
    merchant: 'SONABEL',
    category: 'utilities',
    price: 10_000,
    description: 'Crédit prépayé électricité — saisie du compteur après achat.',
    icon: 'flash-outline'
  },
  {
    id: 'off-airtime',
    title: 'Forfait data 5 Go',
    merchant: 'Orange',
    category: 'utilities',
    price: 2_000,
    badge: 'Flash',
    description: 'Forfait data valable 7 jours — numéro à confirmer.',
    icon: 'phone-portrait-outline'
  },
  {
    id: 'off-market',
    title: 'Panier marché central',
    merchant: 'Marché de Ouaga',
    category: 'food',
    price: 7_500,
    description: 'Légumes + fruits de saison — livraison partenaire le jour même.',
    icon: 'cart-outline'
  },
  {
    id: 'off-bus',
    title: 'Ticket bus interurbain',
    merchant: 'STMB',
    category: 'travel',
    price: 6_000,
    description: 'Ouagadougou → Bobo — siège standard, départ le week-end.',
    icon: 'bus-outline'
  }
];
