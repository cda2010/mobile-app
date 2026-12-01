import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du plugin `account-link` — enregistré via `messages()`. */
export const MESSAGES: PluginMessageBundle = {
  en: {
    'Liaison de compte': 'Account linking',
    'Rattacher un compte': 'Link an account',
    'Wallet d’un autre réseau': 'Wallet from another network',
    'Ouverture du rattachement…': 'Opening account linking…',
    'Rattachement impossible à démarrer': 'Unable to start account linking',
    Réessayer: 'Try again',
    'Compte rattaché': 'Account linked',
    'Solde à jour après synchronisation': 'Balance updated after synchronisation',

    // Libellés des écrans servis par payment-2.
    'Wallet à lier': 'Wallet to link',
    'Choisissez le wallet / opérateur à rattacher à votre profil.':
      'Choose the wallet / operator to link to your profile.',
    'Récapitulatif liaison de compte': 'Account linking summary',
    'Validation échouée': 'Validation failed',
    'Code refusé': 'Code rejected',
    'Parcours trop long — réessayez': 'Journey too long — please try again'
  }
};
