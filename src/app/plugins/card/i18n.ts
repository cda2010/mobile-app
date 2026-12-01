import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du plugin `card` — enregistré via `messages()`. */
export const MESSAGES: PluginMessageBundle = {
  fr: {
    'card.usedLine': '{{used}} utilisés sur {{cap}} ce mois',
  },
  en: {
    'card.usedLine': '{{used}} used of {{cap}} this month',
    'Ma carte': 'My card',
    'Carte virtuelle': 'Virtual card',
    'Carte virtuelle adossée à votre portefeuille, utilisable en ligne et sans contact.':
      'Virtual card linked to your wallet, usable online and contactless.',
    'Bloquer la carte': 'Block card',
    'Suspend tous les paiements': 'Suspends all payments',
    'Paiements en ligne': 'Online payments',
    'E-commerce et abonnements': 'E-commerce and subscriptions',
    'Sans contact': 'Contactless',
    'Paiements NFC en magasin': 'In-store NFC payments',
    'Plafond de paiement mensuel': 'Monthly payment limit',
    'Sur le plafond mensuel': 'Of the monthly limit',
    'Dépensé ce mois': 'Spent this month',
    'Derniers paiements carte': 'Recent card payments',
    '12 paiements': '12 payments',
    'Abonnement streaming': 'Streaming subscription',
    'En ligne · 3 sept.': 'Online · 3 Sep',
    'Sans contact · 2 sept.': 'Contactless · 2 Sep',
    'Récurrent · 1 sept.': 'Recurring · 1 Sep',
    'Virtuelle et physique': 'Virtual and physical',
  }
};
