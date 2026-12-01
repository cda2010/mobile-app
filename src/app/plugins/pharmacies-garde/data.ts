export type PharmacyDuty = 'TONIGHT' | 'WEEKEND' | 'DAY';

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  city: string;
  district: string;
  phone: string;
  lat?: number;
  lng?: number;
  onDuty: boolean;
  duty: PharmacyDuty;
  openUntil: string;
  services: string[];
}

export const DUTY_LABELS: Record<PharmacyDuty, string> = {
  TONIGHT: 'Garde de nuit',
  WEEKEND: 'Garde week-end',
  DAY: 'Ouverte'
};
