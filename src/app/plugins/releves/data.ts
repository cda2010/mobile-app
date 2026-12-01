export interface BankStatement {
  id: string;
  periodLabel: string;
  opening: number;
  closing: number;
  pdfReady: boolean;
}

export interface StatementLine {
  id: string;
  statementId: string;
  label: string;
  amount: number;
  at: string;
}

export const INITIAL_STATEMENTS: BankStatement[] = [
  {
    id: 'rlv-2026-08',
    periodLabel: 'Août 2026',
    opening: 1_245_000,
    closing: 987_500,
    pdfReady: true
  },
  {
    id: 'rlv-2026-07',
    periodLabel: 'Juillet 2026',
    opening: 1_580_000,
    closing: 1_245_000,
    pdfReady: true
  },
  {
    id: 'rlv-2026-06',
    periodLabel: 'Juin 2026',
    opening: 1_320_000,
    closing: 1_580_000,
    pdfReady: true
  },
  {
    id: 'rlv-2026-05',
    periodLabel: 'Mai 2026',
    opening: 1_100_000,
    closing: 1_320_000,
    pdfReady: false
  }
];

export const INITIAL_LINES: StatementLine[] = [
  {
    id: 'ln-1',
    statementId: 'rlv-2026-08',
    label: 'Virement salaire ACME SA',
    amount: 850_000,
    at: '2026-08-05T08:00:00'
  },
  {
    id: 'ln-2',
    statementId: 'rlv-2026-08',
    label: 'Prélèvement SONABEL',
    amount: -42_500,
    at: '2026-08-12T10:15:00'
  },
  {
    id: 'ln-3',
    statementId: 'rlv-2026-08',
    label: 'Retrait DAB Ouaga 2000',
    amount: -100_000,
    at: '2026-08-18T17:40:00'
  },
  {
    id: 'ln-4',
    statementId: 'rlv-2026-08',
    label: 'Transfert Orange Money',
    amount: -75_000,
    at: '2026-08-22T14:05:00'
  },
  {
    id: 'ln-5',
    statementId: 'rlv-2026-08',
    label: 'Frais tenue de compte',
    amount: -2_500,
    at: '2026-08-31T23:59:00'
  },
  {
    id: 'ln-6',
    statementId: 'rlv-2026-07',
    label: 'Virement salaire ACME SA',
    amount: 850_000,
    at: '2026-07-05T08:00:00'
  },
  {
    id: 'ln-7',
    statementId: 'rlv-2026-07',
    label: 'Paiement loyer',
    amount: -180_000,
    at: '2026-07-08T09:30:00'
  },
  {
    id: 'ln-8',
    statementId: 'rlv-2026-07',
    label: 'ONEA — facture eau',
    amount: -18_750,
    at: '2026-07-15T11:00:00'
  }
];
