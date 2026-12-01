export type CardType = 'PHYSICAL' | 'VIRTUAL';
export type CardStatus = 'ACTIVE' | 'FROZEN' | 'EXPIRED';

export interface CardLine {
  id: string;
  label: string;
  last4: string;
  type: CardType;
  status: CardStatus;
  network: string;
}

export const TYPE_LABELS: Record<CardType, string> = {
  PHYSICAL: 'Physique',
  VIRTUAL: 'Virtuelle'
};

export const STATUS_LABELS: Record<CardStatus, string> = {
  ACTIVE: 'Active',
  FROZEN: 'Gelée',
  EXPIRED: 'Expirée'
};

export const INITIAL_CARDS: CardLine[] = [
  {
    id: 'card-1',
    label: 'Carte principale',
    last4: '4521',
    type: 'PHYSICAL',
    status: 'ACTIVE',
    network: 'Visa'
  },
  {
    id: 'card-2',
    label: 'Carte virtuelle',
    last4: '8834',
    type: 'VIRTUAL',
    status: 'ACTIVE',
    network: 'Mastercard'
  },
  {
    id: 'card-3',
    label: 'Carte secondaire',
    last4: '1190',
    type: 'PHYSICAL',
    status: 'FROZEN',
    network: 'Visa'
  }
];
