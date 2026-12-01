export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'DONE' | 'CANCELLED';

export interface Branch {
  id: string;
  name: string;
  address: string;
  city: string;
}

export interface Appointment {
  id: string;
  branch: string;
  branchId: string;
  date: string;
  time: string;
  motif: string;
  status: AppointmentStatus;
}

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmé',
  DONE: 'Terminé',
  CANCELLED: 'Annulé'
};

export const MOTIFS = [
  'Ouverture de compte',
  'Retrait important',
  'Conseil épargne',
  'Réclamation',
  'Autre'
] as const;

export const DEMO_BRANCHES: Branch[] = [
  {
    id: 'br-1',
    name: 'Agence Ouaga Centre',
    address: 'Avenue Kwame N’Krumah',
    city: 'Ouagadougou'
  },
  {
    id: 'br-2',
    name: 'Agence Bobo Dioulasso',
    address: 'Rue du Commerce',
    city: 'Bobo-Dioulasso'
  },
  {
    id: 'br-3',
    name: 'Agence Koudougou',
    address: 'Boulevard de la Liberté',
    city: 'Koudougou'
  }
];

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'rdv-1',
    branch: 'Agence Ouaga Centre',
    branchId: 'br-1',
    date: '2026-09-25',
    time: '10:30',
    motif: 'Conseil épargne',
    status: 'CONFIRMED'
  },
  {
    id: 'rdv-2',
    branch: 'Agence Bobo Dioulasso',
    branchId: 'br-2',
    date: '2026-08-12',
    time: '15:00',
    motif: 'Retrait important',
    status: 'DONE'
  }
];
