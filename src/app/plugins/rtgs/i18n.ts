import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du plugin `rtgs`. */
export const MESSAGES: PluginMessageBundle = {
  en: {
    'Transfert RTGS': 'RTGS transfer',
    'Transfert International': 'International transfer',
    'Virement interbancaire grand montant': 'Large-value interbank transfer',
    'Chargement du RTGS…': 'Loading RTGS…',
    'Banque destinataire': 'Destination bank',
    'Compte à débiter': 'Account to debit',
    'Aucune destination disponible': 'No destination available',
    'RTGS impossible à démarrer': 'Unable to start RTGS',
    Continuer: 'Continue',
    'Minimum 1 000 000 FCFA · cut-off jours ouvrés':
      'Minimum 1,000,000 XOF · business-day cut-off',
    Entre: 'Between',
    et: 'and',
    Saisie: 'Details',
    'Validation échouée': 'Validation failed',
    'Code refusé': 'Code rejected',
    'Parcours trop long — réessayez': 'Journey too long — please try again',
    'Changer de compte à débiter': 'Change debit account',
    Annuler: 'Cancel',
    Choisir: 'Choose',
    'Aucun compte disponible': 'No account available'
  }
};
