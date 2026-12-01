export type KycStatus = 'VALID' | 'EXPIRING' | 'EXPIRED';

export interface KycDossier {
  status: KycStatus;
  idType: string;
  idNumber: string;
  expiryDate: string;
  address: string;
  lastUpdate: string;
}

export const STATUS_LABELS: Record<KycStatus, string> = {
  VALID: 'À jour',
  EXPIRING: 'Expire bientôt',
  EXPIRED: 'Expiré'
};

export const STATUS_ICONS: Record<KycStatus, string> = {
  VALID: 'checkmark-circle',
  EXPIRING: 'warning',
  EXPIRED: 'close-circle'
};

export const ID_TYPES = ['CNI', 'Passeport', 'Carte consulaire'] as const;

export const INITIAL_KYC: KycDossier = {
  status: 'EXPIRING',
  idType: 'CNI',
  idNumber: 'B12345678',
  expiryDate: '2026-11-15',
  address: 'Ouaga 2000, Secteur 15, Rue 12.45',
  lastUpdate: '2024-03-18'
};
