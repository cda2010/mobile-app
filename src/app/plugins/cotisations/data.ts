export type AssociationStatus = 'PAID' | 'DUE';

export type AssociationPeriod = 'mensuelle' | 'trimestrielle' | 'annuelle';

export interface Association {
  id: string;
  name: string;
  /** Montant dû (XOF). */
  dueAmount: number;
  period: AssociationPeriod;
  membersCount: number;
  myStatus: AssociationStatus;
}

export const PERIOD_LABELS: Record<AssociationPeriod, string> = {
  mensuelle: 'Mensuelle',
  trimestrielle: 'Trimestrielle',
  annuelle: 'Annuelle'
};

export const DUE_AMOUNTS = [2_500, 5_000, 10_000, 15_000, 25_000, 50_000];

export const INITIAL_ASSOCIATIONS: Association[] = [
  {
    id: 'as-demo-1',
    name: 'Association des commerçants',
    dueAmount: 10_000,
    period: 'mensuelle',
    membersCount: 128,
    myStatus: 'DUE'
  },
  {
    id: 'as-demo-2',
    name: 'Mutuelle santé locale',
    dueAmount: 5_000,
    period: 'trimestrielle',
    membersCount: 64,
    myStatus: 'PAID'
  },
  {
    id: 'as-demo-3',
    name: 'Club sportif du quartier',
    dueAmount: 2_500,
    period: 'mensuelle',
    membersCount: 42,
    myStatus: 'DUE'
  }
];
