import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du tool `resume` — enregistré via `messages()`. */
export const MESSAGES: PluginMessageBundle = {
  en: {
    'Reprise de l’opération…': 'Resuming the transaction…',
    'Reprise impossible': 'Cannot resume',
    'Impossible de reprendre cette opération': 'Unable to resume this transaction',
    'Retour à l’historique': 'Back to history',
    'Parcours trop long — réessayez': 'Too many steps — please try again',
    'Validation échouée': 'Submission failed',
    'Code refusé': 'Code rejected',
    Réessayer: 'Retry',
    // Défi OTP gateway (`p2-journey-renderer`) — sans traduction jusqu'ici.
    'Validez le paiement': 'Confirm the payment',
    'Saisissez le code reçu par SMS pour confirmer.': 'Enter the code received by SMS to confirm.',
    'Code de confirmation': 'Confirmation code',
    'Opération réussie': 'Transaction completed',
    // Libellés produit d'une opération reprise
    'Paiement de facture': 'Bill payment',
    'Transfert de compte': 'Account transfer',
    'Transfert d’argent': 'Money transfer',
    'Réception de transfert': 'Incoming transfer',
    Dépôt: 'Deposit',
    Retrait: 'Withdrawal',
    Paiement: 'Payment',
    Opération: 'Transaction'
  }
};
