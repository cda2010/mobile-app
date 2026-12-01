export type InboundStatus = 'PENDING' | 'READY' | 'COLLECTED';

export type RemittanceProvider = 'WU' | 'RIA' | 'MONEYGRAM';

export interface InboundTransfer {
  id: string;
  sender: string;
  corridor: string;
  amount: number;
  status: InboundStatus;
  reference: string;
  provider: RemittanceProvider;
}

export const PROVIDER_LABELS: Record<RemittanceProvider, string> = {
  WU: 'Western Union',
  RIA: 'Ria Money Transfer',
  MONEYGRAM: 'MoneyGram'
};

export const PROVIDER_ICONS: Record<RemittanceProvider, string> = {
  WU: 'globe-outline',
  RIA: 'airplane-outline',
  MONEYGRAM: 'cash-outline'
};

export const INITIAL_INBOUND: InboundTransfer[] = [
  {
    id: 'in-demo-1',
    sender: 'Marie Dupont',
    corridor: 'France → Sénégal',
    amount: 150_000,
    status: 'READY',
    reference: 'WU-784512',
    provider: 'WU'
  },
  {
    id: 'in-demo-2',
    sender: 'Ahmed Benali',
    corridor: 'Maroc → Côte d’Ivoire',
    amount: 75_000,
    status: 'PENDING',
    reference: 'RIA-339201',
    provider: 'RIA'
  },
  {
    id: 'in-demo-3',
    sender: 'John Smith',
    corridor: 'USA → Mali',
    amount: 220_000,
    status: 'READY',
    reference: 'MG-901234',
    provider: 'MONEYGRAM'
  }
];
