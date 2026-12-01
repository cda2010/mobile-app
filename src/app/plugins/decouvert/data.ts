export interface OverdraftState {
  authorizedLimit: number;
  used: number;
  available: number;
  nextReviewDate: string;
}

export const INITIAL_OVERDRAFT: OverdraftState = {
  authorizedLimit: 500_000,
  used: 385_000,
  available: 115_000,
  nextReviewDate: '2026-12-15'
};

/** Seuil d’alerte usage (%). */
export const HIGH_USAGE_THRESHOLD = 75;
