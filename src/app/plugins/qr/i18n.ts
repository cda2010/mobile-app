import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du plugin `qr` — enregistré via `messages()`. */
export const MESSAGES: PluginMessageBundle = {
  fr: {
    'qr.limitPay': '{{used}} payés ce mois · plafond {{max}}',
    'qr.limitReceive': '{{balance}} sur le compte · encours autorisé {{max}}',
  },
  en: {
    'qr.limitReceive': '{{balance}} in the account · authorised outstanding {{max}}',
    'qr.limitPay': '{{used}} paid this month · limit {{max}}',
    'Alimentation Wend-Kuuni · code 4471': 'Alimentation Wend-Kuuni · code 4471',
    Wallet: 'Wallet',
    'Compte courant': 'Current account',
    'confirmation immédiate au marchand': 'instant confirmation to the merchant',
    'Paiement accepté': 'Payment accepted',
    Marchand: 'Merchant',
    'Code marchand 4471 · Ouagadougou': 'Merchant code 4471 · Ouagadougou',
    'payés ce mois': 'paid this month',
    'Recevoir de l’argent': 'Receive money',
    'Scannez le QR affiché par le marchand, puis saisissez le montant.':
      'Scan the QR code shown by the merchant, then enter the amount.',
    'Faites scanner ce QR ou partagez votre identifiant pour recevoir un paiement.':
      'Let them scan this QR code or share your payment ID to receive a payment.',
    'Payer depuis': 'Pay from',
    'Recevoir sur': 'Receive on',
    'Alignez le QR du marchand dans le cadre': 'Line up the merchant QR code in the frame',
    'Simuler la lecture': 'Simulate scan',
    'Saisir le code marchand': 'Enter merchant code',
    'Votre identifiant': 'Your payment ID',
    'Demander un montant précis': 'Request a specific amount',
    'Lien partagé': 'Link shared',
    'Votre identifiant de paiement a été partagé. Toute somme reçue est créditée immédiatement.':
      'Your payment ID has been shared. Any amount received is credited instantly.',
    'Payer marchand': 'Pay a merchant',
    'Payer un marchand': 'Pay a merchant',
    'Paiement QR': 'QR payment',
    'Recevoir un paiement': 'Receive a payment',
    'QR ou code marchand': 'QR or merchant code',
    'Votre QR et votre identifiant': 'Your QR code and payment ID',
  }
};
