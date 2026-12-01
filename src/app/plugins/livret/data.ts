export interface SavingsBookState {
  balance: number;
  rateApr: number;
  accruedYtd: number;
}

export const INITIAL_SAVINGS: SavingsBookState = {
  balance: 2_450_000,
  rateApr: 3.25,
  accruedYtd: 58_750
};

export const SIMULATE_AMOUNTS = [50_000, 100_000, 250_000, 500_000, 1_000_000];
export const SIMULATE_MONTHS = [3, 6, 12, 24, 36];
