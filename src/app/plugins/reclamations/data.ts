export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'CLOSED';

export interface TicketMessage {
  id: string;
  author: 'client' | 'bank';
  body: string;
  at: string;
}

export interface Ticket {
  id: string;
  subject: string;
  status: TicketStatus;
  createdAt: string;
  messages: TicketMessage[];
}

export const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Ouverte',
  IN_PROGRESS: 'En cours',
  CLOSED: 'Clôturée'
};

export const INITIAL_TICKETS: Ticket[] = [
  {
    id: 'rec-1',
    subject: 'Frais de tenue de compte',
    status: 'IN_PROGRESS',
    createdAt: '2026-09-10T09:15:00',
    messages: [
      {
        id: 'msg-1',
        author: 'client',
        body: 'Je conteste les frais prélevés en août.',
        at: '2026-09-10T09:15:00'
      },
      {
        id: 'msg-2',
        author: 'bank',
        body: 'Votre dossier est en cours d’analyse par le service réclamation.',
        at: '2026-09-11T14:30:00'
      }
    ]
  },
  {
    id: 'rec-2',
    subject: 'Retard virement SWIFT',
    status: 'CLOSED',
    createdAt: '2026-08-02T11:00:00',
    messages: [
      {
        id: 'msg-3',
        author: 'client',
        body: 'Mon virement n’est pas arrivé après 5 jours.',
        at: '2026-08-02T11:00:00'
      },
      {
        id: 'msg-4',
        author: 'bank',
        body: 'Le virement a été crédité le 04/08. Dossier clôturé.',
        at: '2026-08-05T16:45:00'
      }
    ]
  }
];
