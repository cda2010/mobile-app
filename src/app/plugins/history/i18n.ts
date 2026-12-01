import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du plugin `history` — enregistré via `messages()`. */
export const MESSAGES: PluginMessageBundle = {
  fr: {
    // Codes rôle valideur (payment-2 `approval_step_instance.candidate_groups`).
    CHEF_AGENCE: "Chef d'agence",
    RESPONSABLE_OPERATIONS: 'Responsable des opérations'
  },
  en: {
    CHEF_AGENCE: 'Branch manager',
    RESPONSABLE_OPERATIONS: 'Head of operations',
    'Toutes vos opérations, entrées et sorties confondues.':
      'All your transactions, incoming and outgoing.',
    "Aujourd'hui": 'Today',
    'Aujourd’hui': 'Today',
    Hier: 'Yesterday',
    'Cette semaine': 'This week',
    'Dépôt agent Zone 4': 'Agent deposit Zone 4',
    'Transfert wallet · 14:02': 'Wallet transfer · 14:02',
    'Paiement marchand · hier': 'Merchant payment · yesterday',
    'Facture juillet · hier': 'July bill · yesterday',
    'Forfait internet 5 Go': '5 GB internet bundle',
    'Détail de l’opération': 'Transaction details',
    "Détail de l'opération": 'Transaction details',
    'Agent / point de retrait': 'Agent / pickup point',
    Agent: 'Agent',
    'Transfert wallet': 'Wallet transfer',
    'Dépôt agent': 'Agent deposit',
    'Paiement de facture': 'Bill payment',
    'Paiement marchand': 'Merchant payment',
    '6 sept. 2026 · 14:02': '6 Sep 2026 · 14:02',
    '6 sept. 2026 · 11:20': '6 Sep 2026 · 11:20',
    '5 sept. 2026 · 18:41': '5 Sep 2026 · 18:41',
    '5 sept. 2026 · 12:15': '5 Sep 2026 · 12:15',
    '5 sept. 2026 · 09:08': '5 Sep 2026 · 09:08',
    'Rejouer la transaction': 'Replay transaction',
    // Reprise d'une opération laissée ouverte
    'À terminer': 'To finish',
    'Continuer l’opération': 'Continue the transaction',
    'Il reste une étape pour la terminer': 'One step left to complete it',
    // Statuts
    'À valider': 'To approve',
    'En validation': 'Awaiting approval',
    'En attente': 'Pending',
    'Code à saisir': 'Code required',
    'À corriger': 'To correct',
    Validée: 'Confirmed',
    Échouée: 'Failed',
    Annulée: 'Cancelled',
    Expirée: 'Expired',
    // Suivi de validation
    'Suivi de validation': 'Approval tracking',
    'Voir où en est votre opération': 'See where your transaction stands',
    'Chargement du circuit de validation': 'Loading approval chain',
    'Impossible de charger le circuit de validation': 'Unable to load the approval chain',
    'Aucun circuit de validation pour cette opération': 'No approval chain for this transaction',
    'Validation terminée': 'Approval completed',
    'Validation refusée': 'Approval rejected',
    'Validation annulée': 'Approval cancelled',
    'Validation invalidée': 'Approval invalidated',
    'Aucune action de validation en attente.': 'No pending approval action.',
    'Niveau {{level}} sur {{total}}': 'Level {{level}} of {{total}}',
    'En attente de {{count}} validation(s) par {{who}}.':
      'Waiting for {{count}} approval(s) from {{who}}.',
    'En attente de {{count}} validation(s) par un valideur habilité.':
      'Waiting for {{count}} approval(s) from an authorised approver.',
    Niveau: 'Level',
    'validation(s)': 'approval(s)',
    Valideurs: 'Approvers',
    Valideur: 'Approver',
    Validé: 'Approved',
    Refusé: 'Rejected',
    Ignoré: 'Skipped',
    'À venir': 'Upcoming',
    Réessayer: 'Retry',
    Fermer: 'Close'
  }
};
