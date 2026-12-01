/** Cartes carburant — données seed du plugin. */

export interface FuelCard {
  id: string;
  label: string;
  /** 4 derniers chiffres affichés. */
  last4: string;
  /** Solde disponible en FCFA. */
  balance: number;
  /** Réseau / enseigne. */
  network: string;
  /** Plaque ou bénéficiaire (optionnel). */
  plate?: string;
  status: 'active' | 'blocked';
}

export const FUEL_NETWORKS = [
  { id: 'total', label: 'TotalEnergies', icon: 'flame-outline' },
  { id: 'shell', label: 'Shell', icon: 'water-outline' },
  { id: 'oryx', label: 'Oryx', icon: 'car-outline' },
  { id: 'all', label: 'Multi-stations', icon: 'map-outline' }
] as const;

export const INITIAL_FUEL_CARDS: FuelCard[] = [
  {
    id: 'fc-1',
    label: 'Véhicule pro',
    last4: '4821',
    balance: 85000,
    network: 'TotalEnergies',
    plate: '11 AA 01 BF',
    status: 'active'
  },
  {
    id: 'fc-2',
    label: 'Familiale',
    last4: '9033',
    balance: 42000,
    network: 'Multi-stations',
    plate: '25 BK 44 BF',
    status: 'active'
  }
];

export const RECHARGE_AMOUNTS = [10000, 25000, 50000, 100000] as const;
export const VOUCHER_AMOUNTS = [5000, 10000, 15000, 20000] as const;
