/** Tontines — données seed du plugin. */

export type TontineFrequency = 'Hebdomadaire' | 'Mensuelle';

export interface TontineMember {
  id: string;
  name: string;
  ini: string;
  paid: boolean;
  /** Tour où ce membre reçoit la cagnotte (1-based). */
  turn: number;
}

export interface Tontine {
  id: string;
  name: string;
  /** Cotisation par membre / tour. */
  contribution: number;
  frequency: TontineFrequency;
  /** Tour en cours (1-based). */
  round: number;
  /** Nombre total de tours (= membres). */
  totalRounds: number;
  /** Code d’invitation. */
  inviteCode: string;
  /** Index du prochain bénéficiaire (0-based dans members). */
  nextBeneficiaryIndex: number;
  members: TontineMember[];
  /** L’utilisateur a déjà cotisé pour le tour en cours. */
  myPaid: boolean;
  role: 'admin' | 'member';
}

export const FREQUENCIES: TontineFrequency[] = ['Hebdomadaire', 'Mensuelle'];
export const CONTRIBUTION_AMOUNTS = [5000, 10000, 25000, 50000] as const;

export const INITIAL_TONTINES: Tontine[] = [
  {
    id: 'tn-1',
    name: 'Solidarité Ouaga',
    contribution: 25000,
    frequency: 'Mensuelle',
    round: 3,
    totalRounds: 6,
    inviteCode: 'TONT-OUAGA',
    nextBeneficiaryIndex: 2,
    myPaid: false,
    role: 'admin',
    members: [
      { id: 'm1', name: 'Aminata T.', ini: 'AT', paid: true, turn: 1 },
      { id: 'm2', name: 'Ibrahim S.', ini: 'IS', paid: true, turn: 2 },
      { id: 'm3', name: 'Vous', ini: 'VO', paid: false, turn: 3 },
      { id: 'm4', name: 'Fatou K.', ini: 'FK', paid: true, turn: 4 },
      { id: 'm5', name: 'Moussa D.', ini: 'MD', paid: false, turn: 5 },
      { id: 'm6', name: 'Awa N.', ini: 'AN', paid: true, turn: 6 }
    ]
  },
  {
    id: 'tn-2',
    name: 'Épargne bureau',
    contribution: 10000,
    frequency: 'Hebdomadaire',
    round: 2,
    totalRounds: 4,
    inviteCode: 'TONT-BURO',
    nextBeneficiaryIndex: 1,
    myPaid: true,
    role: 'member',
    members: [
      { id: 'm1', name: 'Kofi A.', ini: 'KA', paid: true, turn: 1 },
      { id: 'm2', name: 'Vous', ini: 'VO', paid: true, turn: 2 },
      { id: 'm3', name: 'Salimata B.', ini: 'SB', paid: true, turn: 3 },
      { id: 'm4', name: 'Jean P.', ini: 'JP', paid: false, turn: 4 }
    ]
  }
];
