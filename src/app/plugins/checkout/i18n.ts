import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du tool `checkout`. */
export const MESSAGES: PluginMessageBundle = {
  fr: {
    'checkout.pinHint': 'Saisissez votre code secret pour valider.'
  },
  en: {
    'checkout.pinHint': 'Enter your secret code to confirm.',
    'Confirmez le paiement': 'Confirm payment',
    'Vérifiez le récapitulatif, puis validez avec votre code secret.':
      'Review the summary, then confirm with your secret code.',
    'Total débité': 'Total debited',
    'Saisissez votre code secret': 'Enter your secret code',
    'Valider par Face ID': 'Confirm with Face ID',
    'Moyen de paiement': 'Payment method',
    Bénéficiaire: 'Beneficiary',
    'Transaction sécurisée': 'Secure transaction'
  }
};
