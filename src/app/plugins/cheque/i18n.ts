import type { PluginMessageBundle } from '@coris/plugin-sdk';

/** i18n du plugin `cheque` — enregistré via `messages()`. */
export const MESSAGES: PluginMessageBundle = {
  fr: {
    'cheque.books': '{{count}} carnets',
    'cheque.book': '{{count}} carnet',
    'cheque.cheques': '{{count}} chèques',
    'cheque.pickup': 'Retrait',
    'cheque.requestBody.one':
      '{{count}} carnet sera disponible sous 5 jours ouvrés. Vous recevrez un SMS.',
    'cheque.requestBody.many':
      '{{count}} carnets seront disponibles sous 5 jours ouvrés. Vous recevrez un SMS.',
  },
  en: {
    'cheque.requestBody.many':
      '{{count}} chequebooks will be available within 5 business days. You will receive an SMS.',
    'cheque.requestBody.one':
      '{{count}} chequebook will be available within 5 business days. You will receive an SMS.',
    'cheque.pickup': 'Pickup',
    'cheque.cheques': '{{count}} cheques',
    'cheque.book': '{{count}} chequebook',
    'cheque.books': '{{count}} chequebooks',
    'Nombre de carnets': 'Number of chequebooks',
    'Chèques au total': 'Cheques in total',
    'Chèques restants': 'Cheques remaining',
    'Frais par carnet': 'Fee per chequebook',
    'Total des frais': 'Total fees',
    Livraison: 'Delivery',
    'Livraison à domicile': 'Home delivery',
    'Retrait au guichet · 5 jours': 'Branch pickup · 5 days',
    'Envoyer la demande': 'Submit request',
    'Demande enregistrée': 'Request recorded',
    'Demande en cours': 'Request in progress',
    'Carnets demandés': 'Chequebooks requested',
    'sur 25': 'of 25',
    '5 jours ouvrés': '5 business days',
    'Les frais sont prélevés à la validation. Un SMS vous prévient dès que le carnet est disponible.':
      'Fees are charged on confirmation. You will get an SMS as soon as the chequebook is ready.',
    'Délai de mise à disposition : 5 jours ouvrés. Frais : 2 500 F par carnet de 25 chèques.':
      'Availability: 5 business days. Fee: 2,500 F per book of 25 cheques.',
    'Carnet en cours · n° 4412001 à 4412025': 'Current book · no. 4412001 to 4412025',
    '1 carnet · déposée le 2 septembre · retrait prévu le 9':
      '1 chequebook · submitted on 2 September · pickup on the 9th',
    'Agence Kwame N’Krumah': 'Kwame N’Krumah branch',
    'Agence Ouaga 2000': 'Ouaga 2000 branch',
    '+3 000 F · 7 jours': '+3,000 F · 7 days',
    Chéquier: 'Chequebook',
    'Demande de chéquier': 'Chequebook request',
  }
};
