export type DigitalChequeStatus = 'AVAILABLE' | 'USED' | 'OPPOSED' | 'PENDING';

export interface DigitalCheque {
  id: string;
  number: string;
  status: DigitalChequeStatus;
}

export const STATUS_LABELS: Record<DigitalChequeStatus, string> = {
  AVAILABLE: 'Disponible',
  USED: 'Utilisé',
  OPPOSED: 'Opposé',
  PENDING: 'En attente'
};

export const STATUS_ICONS: Record<DigitalChequeStatus, string> = {
  AVAILABLE: 'checkmark-circle-outline',
  USED: 'document-text-outline',
  OPPOSED: 'close-circle-outline',
  PENDING: 'time-outline'
};

export const INITIAL_CHEQUES: DigitalCheque[] = [
  { id: 'chq-001', number: '0001245', status: 'AVAILABLE' },
  { id: 'chq-002', number: '0001246', status: 'AVAILABLE' },
  { id: 'chq-003', number: '0001247', status: 'USED' },
  { id: 'chq-004', number: '0001248', status: 'OPPOSED' },
  { id: 'chq-005', number: '0001249', status: 'PENDING' }
];
