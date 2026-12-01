/** Tickets restaurant — données seed. */

export interface MealCard {
  id: string;
  label: string;
  last4: string;
  /** Solde disponible en FCFA. */
  balance: number;
  /** Plafond journalier restant. */
  dailyLeft: number;
  /** Émetteur. */
  issuer: string;
  status: 'active' | 'blocked';
}

export interface MealTx {
  id: string;
  merchant: string;
  amount: number;
  when: string;
  cardId: string;
}

export const MEAL_ISSUERS = [
  { id: 'sodexo', label: 'Pluxee', icon: 'restaurant-outline' },
  { id: 'edenred', label: 'Edenred', icon: 'card-outline' },
  { id: 'up', label: 'Up Déjeuner', icon: 'cafe-outline' },
  { id: 'coris', label: 'Coris Ticket', icon: 'wallet-outline' }
] as const;

export const PAY_AMOUNTS = [1500, 2500, 3500, 5000] as const;

export const INITIAL_MEAL_CARDS: MealCard[] = [
  {
    id: 'mc-1',
    label: 'Ticket pro',
    last4: '7742',
    balance: 48500,
    dailyLeft: 5000,
    issuer: 'Coris Ticket',
    status: 'active'
  },
  {
    id: 'mc-2',
    label: 'Pluxee bureau',
    last4: '1190',
    balance: 22000,
    dailyLeft: 3500,
    issuer: 'Pluxee',
    status: 'active'
  }
];

export const INITIAL_MEAL_TX: MealTx[] = [
  {
    id: 'mtx-1',
    merchant: 'Restaurant Le Baobab',
    amount: 3500,
    when: 'Aujourd’hui · 12:40',
    cardId: 'mc-1'
  },
  {
    id: 'mtx-2',
    merchant: 'Café Bilbalogo',
    amount: 1500,
    when: 'Hier · 13:05',
    cardId: 'mc-1'
  },
  {
    id: 'mtx-3',
    merchant: 'Snack Zone 4',
    amount: 2500,
    when: '4 sept. · 12:20',
    cardId: 'mc-2'
  }
];
