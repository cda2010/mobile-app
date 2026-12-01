import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du plugin `transfer` — enregistré via `messages()`. */
export const MESSAGES: PluginMessageBundle = {
  en: {
    'Vers un wallet, un compte bancaire ou un autre réseau':
      'To a wallet, a bank account or another network',
    'Wallet à wallet': 'Wallet to wallet',
    'Vers un compte bancaire': 'To a bank account',
    'Autre réseau': 'Other network',
    International: 'International',
    'Compte bancaire': 'Bank account',
    'MONTANT À ENVOYER': 'AMOUNT TO SEND',
    'MONTANT DEMANDÉ': 'AMOUNT REQUESTED',
    'MONTANT À RETIRER': 'AMOUNT TO WITHDRAW',
    'MONTANT À TRANSFÉRER': 'AMOUNT TO TRANSFER',
    'MONTANT DE LA RECHARGE': 'TOP-UP AMOUNT',
    'MONTANT DU VERSEMENT': 'DEPOSIT AMOUNT',
    'MONTANT À PAYER': 'AMOUNT TO PAY',
    'Frais 1 % · minimum 100 F': 'Fee 1% · minimum 100 F',
    'Frais 1,5 % · code valable 2 h': 'Fee 1.5% · code valid for 2 h',
    'Aucun frais pour vous': 'No fee for you',
    'Aucun frais pour le client': 'No fee for the customer',
    'reçu sous 5 secondes': 'received within 5 seconds',
    Immédiat: 'Instant',
    'Transfert envoyé': 'Transfer sent',
    'envoyés aujourd’hui': 'sent today',
    'Le contact reçoit un lien de paiement par SMS':
      'The contact receives a payment link by SMS',
    'Par SMS': 'By SMS',
    'Par QR': 'By QR code',
    'Par lien': 'By link',
    'le contact est notifié aussitôt': 'the contact is notified straight away',
    'Notification immédiate': 'Instant notification',
    'Demande envoyée': 'Request sent',
    'demandes envoyées aujourd’hui': 'requests sent today',
    Transfert: 'Transfer',
    'Transfert local': 'Local transfer',
    "Envoyer de l'argent": 'Send money',
    'Envoyer de l’argent': 'Send money',
    "Demander de l'argent": 'Request money',
    'Demander de l’argent': 'Request money',
    'Wallet, banque, autre réseau': 'Wallet, bank, other network',
    'Lien, QR ou SMS': 'Link, QR or SMS',

    // Écran d'entrée du transfert local : le choix de la destination.
    'Chargement du transfert…': 'Loading transfer…',
    'Depuis votre wallet Coris Money': 'From your Coris Money wallet',
    Destination: 'Destination',
    'Vers moi-même': 'To myself',
    Wallet: 'Wallet',
    Entre: 'Between',
    et: 'and',
    'Aucune destination disponible': 'No destination available',
    'Transfert impossible à démarrer': 'Unable to start the transfer',
    Continuer: 'Continue',

    // Libellés des écrans servis par payment-2.
    Saisie: 'Details',
    Montant: 'Amount',
    Devise: 'Currency',
    'Montant invalide': 'Invalid amount',
    'N° compte wallet Coris Money (émetteur)': 'Coris Money wallet number (sender)',
    'Mobile émetteur': 'Sender mobile',
    'N° compte wallet Coris Money (destinataire)': 'Coris Money wallet number (recipient)',
    'Mobile destinataire': 'Recipient mobile',
    'Je confirme les informations du récapitulatif': 'I confirm the summary details',
    'Récapitulatif du transfert': 'Transfer summary',
    'Vérifiez les informations ci-dessous avant de continuer.':
      'Check the details below before continuing.',
    'Validation échouée': 'Validation failed',
    'Code refusé': 'Code rejected',
    'Parcours trop long — réessayez': 'Journey too long — please try again'
  }
};
