export interface CardState {
  frozen: boolean;
  ecommerceEnabled: boolean;
  abroadEnabled: boolean;
  contactlessEnabled: boolean;
  /** Plafond journalier (XOF). */
  dailyLimit: number;
  /** Numéro PAN virtuel complet (affiché masqué côté UI). */
  virtualNumber: string;
}

export const DAILY_LIMIT_AMOUNTS = [25_000, 50_000, 100_000, 150_000, 200_000, 500_000];

export const INITIAL_CARD_STATE: CardState = {
  frozen: false,
  ecommerceEnabled: true,
  abroadEnabled: false,
  contactlessEnabled: true,
  dailyLimit: 100_000,
  virtualNumber: '4532123456789012'
};
