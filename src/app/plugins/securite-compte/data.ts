export interface Device {
  id: string;
  name: string;
  lastSeen: string;
  current: boolean;
  plateforme: string;
}

export interface Consents {
  marketing: boolean;
  partners: boolean;
}

export const INITIAL_CONSENTS: Consents = {
  marketing: true,
  partners: false
};
