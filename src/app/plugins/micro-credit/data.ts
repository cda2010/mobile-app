export type MicroCreditStatus = 'eligible' | 'pending' | 'granted' | 'none';

export interface MicroCreditProfile {
  score: number;
  eligibleAmount: number;
  offerRate: number;
  status: MicroCreditStatus;
}

export const INITIAL_PROFILE: MicroCreditProfile = {
  score: 72,
  eligibleAmount: 350_000,
  offerRate: 11.5,
  status: 'eligible'
};

export const STATUS_LABELS: Record<MicroCreditStatus, string> = {
  eligible: 'Éligible',
  pending: 'Demande en cours',
  granted: 'Offre accordée',
  none: 'Non éligible'
};
