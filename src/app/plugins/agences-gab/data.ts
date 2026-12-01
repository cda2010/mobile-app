export type LocationType = 'BRANCH' | 'ATM';

export interface Location {
  id: string;
  name: string;
  type: LocationType;
  address: string;
  city: string;
  lat?: number;
  lng?: number;
  openNow: boolean;
  services: string[];
}

export const TYPE_LABELS: Record<LocationType, string> = {
  BRANCH: 'Agence',
  ATM: 'GAB'
};

export const TYPE_ICONS: Record<LocationType, string> = {
  BRANCH: 'business-outline',
  ATM: 'card-outline'
};

/** Fallback local — aligné sur le seed CMS `agences-gab` (V8). */
export const INITIAL_LOCATIONS: Location[] = [
  {
    id: 'ag-1',
    name: 'Agence Plateau',
    type: 'BRANCH',
    address: '12 Avenue Chardy',
    city: 'Abidjan',
    lat: 5.3197,
    lng: -4.0127,
    openNow: true,
    services: ['Retrait', 'Dépôt', 'Change', 'Conseiller']
  },
  {
    id: 'ag-2',
    name: 'GAB Cocody Angré',
    type: 'ATM',
    address: 'Carrefour Angré 8e tranche',
    city: 'Abidjan',
    lat: 5.359,
    lng: -3.987,
    openNow: true,
    services: ['Retrait', 'Consultation solde']
  },
  {
    id: 'ag-3',
    name: 'Agence Bouaké Centre',
    type: 'BRANCH',
    address: 'Boulevard de la République',
    city: 'Bouaké',
    lat: 7.6939,
    lng: -5.0303,
    openNow: false,
    services: ['Retrait', 'Dépôt', 'Crédit']
  },
  {
    id: 'ag-4',
    name: 'GAB Marcory Zone 4',
    type: 'ATM',
    address: 'Rue du Canal, Zone 4',
    city: 'Abidjan',
    lat: 5.3012,
    lng: -3.9821,
    openNow: true,
    services: ['Retrait']
  },
  {
    id: 'ag-5',
    name: 'Agence Yamoussoukro',
    type: 'BRANCH',
    address: 'Avenue Houphouët-Boigny',
    city: 'Yamoussoukro',
    lat: 6.8276,
    lng: -5.2893,
    openNow: true,
    services: ['Retrait', 'Dépôt', 'Virement']
  },
  {
    id: 'ag-6',
    name: 'GAB San-Pédro Port',
    type: 'ATM',
    address: 'Zone portuaire',
    city: 'San-Pédro',
    lat: 4.7485,
    lng: -6.6363,
    openNow: true,
    services: ['Retrait', 'Consultation solde']
  }
];
