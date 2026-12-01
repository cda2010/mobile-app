export interface MortgageInstallment {
  number: number;
  dueDate: string;
  amount: number;
  capital: number;
  interest: number;
  remaining: number;
}

export interface MortgageLoan {
  id: string;
  propertyLabel: string;
  remainingCapital: number;
  nextInstallment: number;
  rate: number;
  endDate: string;
  schedule: MortgageInstallment[];
}

export const DEMO_LOANS: MortgageLoan[] = [
  {
    id: 'immo-1',
    propertyLabel: 'Appartement Ouaga 2000',
    remainingCapital: 42_500_000,
    nextInstallment: 485_000,
    rate: 6.2,
    endDate: '2038-06-15',
    schedule: [
      {
        number: 1,
        dueDate: '2026-10-15',
        amount: 485_000,
        capital: 265_000,
        interest: 220_000,
        remaining: 42_235_000
      },
      {
        number: 2,
        dueDate: '2026-11-15',
        amount: 485_000,
        capital: 266_400,
        interest: 218_600,
        remaining: 41_968_600
      },
      {
        number: 3,
        dueDate: '2026-12-15',
        amount: 485_000,
        capital: 267_800,
        interest: 217_200,
        remaining: 41_700_800
      }
    ]
  },
  {
    id: 'immo-2',
    propertyLabel: 'Terrain Bobo-Dioulasso',
    remainingCapital: 8_200_000,
    nextInstallment: 195_000,
    rate: 7.0,
    endDate: '2032-03-20',
    schedule: [
      {
        number: 1,
        dueDate: '2026-10-20',
        amount: 195_000,
        capital: 147_000,
        interest: 48_000,
        remaining: 8_053_000
      },
      {
        number: 2,
        dueDate: '2026-11-20',
        amount: 195_000,
        capital: 147_900,
        interest: 47_100,
        remaining: 7_905_100
      }
    ]
  }
];
