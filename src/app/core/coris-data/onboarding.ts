/** Ported from app/src/data/onboarding.ts */

export type ObStep = {
  welcome?: boolean;
  kicker?: string;
  title?: string;
  body?: string;
  cta?: string;
  legal?: string;
  phone?: boolean;
  otp?: boolean;
  identity?: boolean;
  doc?: boolean;
  pin?: boolean;
};

export const OB: ObStep[] = [
  { welcome: true },
  {
    kicker: 'Étape 1 · Identification',
    title: 'Votre numéro de mobile',
    body: "Il devient l'identifiant de votre portefeuille. Nous vous envoyons un code à 6 chiffres.",
    cta: 'Recevoir le code',
    phone: true,
    legal: 'En continuant, vous acceptez les conditions générales et la politique de confidentialité.'
  },
  {
    kicker: 'Étape 2 · Vérification',
    title: 'Code de vérification',
    body: 'Saisissez les 6 chiffres envoyés au +226 70 12 34 56.',
    cta: 'Vérifier',
    otp: true
  },
  {
    kicker: 'Étape 3 · Votre identité',
    title: 'Vos informations',
    body: 'Elles doivent correspondre exactement à votre pièce d’identité.',
    cta: 'Continuer',
    identity: true
  },
  {
    kicker: 'Étape 4 · KYC',
    title: 'Votre pièce d’identité',
    body: 'Photographiez le document, puis prenez un selfie. Vérification sous 24 h ouvrées.',
    cta: 'Envoyer pour vérification',
    doc: true
  },
  {
    kicker: 'Étape 5 · Sécurité',
    title: 'Créez votre code secret',
    body: 'Quatre chiffres, à saisir pour chaque opération.',
    cta: 'Activer mon compte',
    pin: true
  }
];

export const OB_PROMISES = [
  { icon: 'flash-outline', label: 'Transferts reçus en moins de 5 secondes' },
  { icon: 'storefront-outline', label: 'Plus de 12 000 agents dans la zone UEMOA' },
  { icon: 'shield-outline', label: 'Compte agréé, fonds cantonnés en banque' }
];

export const OB_FIELDS = [
  { label: 'Nom', value: 'TRAORÉ', icon: 'person-outline' },
  { label: 'Prénom(s)', value: 'Aminata', icon: 'person-outline' },
  { label: 'Date de naissance', value: '14 / 03 / 1994', icon: 'gift-outline' },
  { label: 'Pays de résidence', value: 'Burkina Faso', icon: 'globe-outline' }
];

export const OB_DOC_TYPES = [
  { label: 'CNIB', icon: 'id-card-outline' },
  { label: 'Passeport', icon: 'book-outline' },
  { label: 'Carte consulaire', icon: 'document-outline' }
];

export const OTP_DEMO = ['4', '2', '7', '9', '', ''];
