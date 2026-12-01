export type MessageSender = 'user' | 'agent';

export interface SupportMessage {
  id: string;
  from: MessageSender;
  text: string;
  at: string;
}

export interface FaqItem {
  id: string;
  question: string;
  /** Réponse automatique de l’agent. */
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'Comment réinitialiser mon code PIN ?',
    answer:
      'Rendez-vous dans Profil > Sécurité > Modifier le code PIN. Vous recevrez un OTP par SMS pour confirmer le changement.'
  },
  {
    id: 'faq-2',
    question: 'Quels sont les frais de transfert ?',
    answer:
      'Les transferts wallet sont gratuits. Les transferts vers un compte bancaire sont facturés 500 F CFA par opération.'
  },
  {
    id: 'faq-3',
    question: 'Comment contester une transaction ?',
    answer:
      'Ouvrez l’historique, sélectionnez la transaction concernée et appuyez sur « Signaler un problème ». Notre équipe vous répond sous 24 h.'
  },
  {
    id: 'faq-4',
    question: 'Comment activer la biométrie ?',
    answer:
      'Dans Profil > Sécurité, activez « Déverrouillage biométrique ». Votre empreinte ou Face ID remplacera le code PIN à l’ouverture.'
  }
];

export const AGENT_REPLIES = [
  'Merci pour votre message. Un conseiller va vous répondre dans quelques instants.',
  'Je comprends votre demande. Laissez-moi vérifier cela pour vous.',
  'Pourriez-vous préciser la date et le montant de l’opération concernée ?',
  'Votre dossier a été transmis à notre équipe support. Nous vous recontactons sous 24 h.'
];

export const INITIAL_MESSAGES: SupportMessage[] = [
  {
    id: 'msg-welcome',
    from: 'agent',
    text: 'Bonjour ! Je suis votre assistant Coris. Comment puis-je vous aider aujourd’hui ?',
    at: new Date(Date.now() - 60_000).toISOString()
  }
];
