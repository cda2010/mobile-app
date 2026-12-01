import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du plugin `tontine`. */
export const MESSAGES: PluginMessageBundle = {
  fr: {
    'tontine.count': '{{count}} tontines',
    'tontine.countOne': '{{count}} tontine',
    'tontine.round': 'Tour {{round}} / {{total}}',
    'tontine.paidOf': '{{paid}} / {{total}} ont cotisé',
    'tontine.createBody':
      'Tontine « {{name}} » créée. Partagez le code {{code}} pour inviter les membres.',
    'tontine.joinBody': 'Vous avez rejoint « {{name}} ». Prochaine cotisation : {{amount}}.',
    'tontine.payBody':
      '{{amount}} versés pour le tour {{round}} de « {{name}} ». Pot du tour : {{pot}}.'
  },
  en: {
    'tontine.count': '{{count}} tontines',
    'tontine.countOne': '{{count}} tontine',
    'tontine.round': 'Round {{round}} / {{total}}',
    'tontine.paidOf': '{{paid}} / {{total}} have paid',
    'tontine.createBody':
      'Tontine “{{name}}” created. Share code {{code}} to invite members.',
    'tontine.joinBody': 'You joined “{{name}}”. Next contribution: {{amount}}.',
    'tontine.payBody':
      '{{amount}} paid for round {{round}} of “{{name}}”. Round pot: {{pot}}.',
    Tontine: 'Tontine',
    Tontines: 'Tontines',
    'Mes tontines': 'My tontines',
    'Gérez vos cotisations, tours et invitations.':
      'Manage contributions, rounds and invites.',
    'Créer une tontine': 'Create a tontine',
    'Rejoindre': 'Join',
    'Rejoindre une tontine': 'Join a tontine',
    'Cotiser': 'Contribute',
    'Payer ma cotisation': 'Pay my contribution',
    'Détail de la tontine': 'Tontine details',
    Membres: 'Members',
    Cotisation: 'Contribution',
    Fréquence: 'Frequency',
    Hebdomadaire: 'Weekly',
    Mensuelle: 'Monthly',
    'Prochain bénéficiaire': 'Next beneficiary',
    'Pot du tour': 'Round pot',
    'Code d’invitation': 'Invite code',
    'Partager le code': 'Share code',
    'Nom de la tontine': 'Tontine name',
    'Montant de la cotisation': 'Contribution amount',
    'Nombre de membres': 'Number of members',
    Créer: 'Create',
    'Saisir le code': 'Enter the code',
    'ex. TONT-OUAGA': 'e.g. TONT-OUAGA',
    'ex. Solidarité famille': 'e.g. Family solidarity',
    'Cotisation payée': 'Contribution paid',
    'Tontine créée': 'Tontine created',
    'Tontine rejointe': 'Tontine joined',
    'Déjà cotisé': 'Already paid',
    'À cotiser': 'Due',
    'Place libre': 'Open seat',
    Vous: 'You',
    'Épargne collective': 'Group savings',
    'Tour en cours': 'Current round',
    'Aucune tontine pour le moment.': 'No tontines yet.',
    'Créez ou rejoignez votre première tontine.': 'Create or join your first tontine.',
    'Code invalide': 'Invalid code',
    Organisateur: 'Organizer',
    'Cagnotte partagée entre membres': 'Shared pot among members',
    Pot: 'Pot',
    Tour: 'Round',
    'Tours et cotisations': 'Rounds and contributions',
    'Définir cotisation et membres': 'Set contribution and members',
    'Avec un code d’invitation': 'With an invite code',
    'Versement du tour en cours': 'Current round payment',
    Copié: 'Copied'
  }
};
