export interface AccountCoords {
  iban: string;
  bic: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
}

export const INITIAL_COORDS: AccountCoords = {
  iban: 'BF42 CORI 0012 3456 7890 1234 5678 9012',
  bic: 'CORIBFBF',
  bankName: 'Coris Bank International',
  accountName: 'Kofi OUEDRAOGO',
  accountNumber: '00123456789012'
};
