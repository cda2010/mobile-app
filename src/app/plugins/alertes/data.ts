export type AlertType = 'LOW_BALANCE' | 'LARGE_TX' | 'BILL_DUE' | 'BUDGET_OVER';

export interface AlertRule {
  id: string;
  type: AlertType;
  enabled: boolean;
  /** Seuil en XOF (solde bas, grosse transaction, budget). */
  threshold?: number;
}

export interface AlertNotification {
  id: string;
  type: AlertType;
  title: string;
  body: string;
  at: string;
  read: boolean;
}

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
  LOW_BALANCE: 'Solde bas',
  LARGE_TX: 'Grosse transaction',
  BILL_DUE: 'Facture à payer',
  BUDGET_OVER: 'Budget dépassé'
};

export const ALERT_TYPE_ICONS: Record<AlertType, string> = {
  LOW_BALANCE: 'wallet-outline',
  LARGE_TX: 'trending-up-outline',
  BILL_DUE: 'receipt-outline',
  BUDGET_OVER: 'pie-chart-outline'
};

export const THRESHOLD_AMOUNTS = [10_000, 25_000, 50_000, 100_000, 250_000];

export const INITIAL_RULES: AlertRule[] = [
  { id: 'ar-1', type: 'LOW_BALANCE', enabled: true, threshold: 25_000 },
  { id: 'ar-2', type: 'LARGE_TX', enabled: true, threshold: 100_000 },
  { id: 'ar-3', type: 'BILL_DUE', enabled: true },
  { id: 'ar-4', type: 'BUDGET_OVER', enabled: false, threshold: 50_000 }
];

export const INITIAL_NOTIFICATIONS: AlertNotification[] = [
  {
    id: 'nt-1',
    type: 'LOW_BALANCE',
    title: 'Solde bas',
    body: 'Votre solde est inférieur à 25 000 F CFA.',
    at: '2026-09-19T08:15:00',
    read: false
  },
  {
    id: 'nt-2',
    type: 'LARGE_TX',
    title: 'Grosse transaction',
    body: 'Un débit de 150 000 F CFA a été détecté sur votre compte.',
    at: '2026-09-18T16:42:00',
    read: true
  },
  {
    id: 'nt-3',
    type: 'BILL_DUE',
    title: 'Facture SONABEL',
    body: 'Votre facture SONABEL est due dans 3 jours.',
    at: '2026-09-17T10:00:00',
    read: true
  },
  {
    id: 'nt-4',
    type: 'BUDGET_OVER',
    title: 'Budget dépassé',
    body: 'L’enveloppe « Loisirs » a dépassé son plafond mensuel.',
    at: '2026-09-16T19:30:00',
    read: true
  }
];
