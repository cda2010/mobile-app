import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du plugin `insurance` — enregistré via `messages()`. */
export const MESSAGES: PluginMessageBundle = {
  fr: {
    'insurance.subscribeBody':
      'Votre couverture « {{plan}} » est active. Prélèvement mensuel de {{amount}}.',
    'insurance.claimBody':
      'Votre déclaration « {{type}} » a été enregistrée. Un conseiller vous contacte sous 24 h.',
    'insurance.documentBody': '« {{document}} » a été envoyé à votre adresse e-mail.',
  },
  en: {
    'insurance.documentBody': '“{{document}}” has been sent to your email address.',
    'insurance.claimBody':
      'Your “{{type}}” claim has been recorded. An advisor will contact you within 24 h.',
    'insurance.subscribeBody':
      'Your “{{plan}}” cover is active. Monthly debit of {{amount}}.',
    'Micro-assurance débitée sur votre portefeuille.':
      'Micro-insurance debited from your wallet.',
    '1 contrat actif': '1 active policy',
    'Mes contrats': 'My policies',
    'Couvertures actives': 'Active coverage',
    'Couvertures actives sur votre portefeuille.': 'Active coverage on your wallet.',
    'Aucun autre contrat pour le moment.': 'No other policy for now.',
    'Actif · renouvellement le 30/09': 'Active · renews on 30/09',
    'Santé, voyage, scolaire': 'Health, travel, school',
    'Offres disponibles': 'Available plans',
    'Choisissez une offre. Prélèvement mensuel sur votre portefeuille.':
      'Choose a plan. Monthly debit from your wallet.',
    'Prélèvement automatique le 1er de chaque mois. Résiliable à tout moment.':
      'Automatic debit on the 1st of each month. Cancel at any time.',
    'Souscription confirmée': 'Subscription confirmed',
    'Santé famille': 'Family health',
    'Couverture soins · plafond 500 000 F/an': 'Medical cover · limit 500,000 F/year',
    'Voyage UEMOA': 'WAEMU travel',
    'Assistance 24 h/24 · 15 jours': '24/7 assistance · 15 days',
    Scolaire: 'School',
    'Frais médicaux scolaires · 1 enfant': 'School medical expenses · 1 child',
    'Déclarer un sinistre': 'File a claim',
    'Assistance sous 24 h': 'Support within 24 h',
    'Décrivez l’événement. Un conseiller vous rappelle sous 24 h.':
      'Describe what happened. An advisor will call you back within 24 h.',
    'Envoyer la déclaration': 'Submit claim',
    'Sinistre déclaré': 'Claim filed',
    'Soins de santé': 'Healthcare',
    'Incident de voyage': 'Travel incident',
    Documents: 'Documents',
    'Attestations et CGV': 'Certificates and terms',
    'Attestations et conditions générales.': 'Certificates and terms and conditions.',
    'Attestation Santé famille': 'Family health certificate',
    'CGV micro-assurance Coris': 'Coris micro-insurance terms',
    'Conditions générales': 'Terms and conditions',
    'Document envoyé': 'Document sent',
    'Valable jusqu’au 30/09/2026': 'Valid until 30/09/2026',
    Assurance: 'Insurance',
  }
};
