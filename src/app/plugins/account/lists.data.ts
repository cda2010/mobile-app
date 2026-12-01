import type { PluginInfoListEntry } from '@coris/plugin-sdk';

/** Contenu info-lists du module Compte — rendu via shell `/list`. */
export const ACCOUNT_INFO_LISTS: PluginInfoListEntry[] = [
  {
    id: 'agents',
    title: 'Points de vente',
    sub: 'Agents et guichets ouverts autour de vous.',
    groups: [
      {
        title: "À moins d'1 km",
        items: [
          {
            icon: 'storefront-outline',
            label: 'Kiosque Zone 4',
            sub: 'Dépôt et retrait · ouvert',
            value: '350 m',
            valueColor: '#0E8F63'
          },
          {
            icon: 'storefront-outline',
            label: 'Boutique Nabasnogo',
            sub: 'Dépôt et retrait · ouvert',
            value: '620 m',
            valueColor: '#0E8F63'
          },
          {
            icon: 'cash-outline',
            label: 'DAB Coris Ouaga 2000',
            sub: 'Retrait carte 24 h/24',
            value: '900 m',
            valueColor: '#0E8F63'
          }
        ]
      },
      {
        title: 'Plus loin',
        items: [
          {
            icon: 'business-outline',
            label: 'Agence Kwame N’Krumah',
            sub: 'Ouvre à 07:30',
            value: '2,4 km'
          },
          {
            icon: 'storefront-outline',
            label: 'Alimentation Wend-Kuuni',
            sub: 'Fermé',
            value: '3,1 km',
            valueColor: '#B4472A'
          }
        ]
      }
    ]
  },
  {
    id: 'statements',
    title: 'Relevés & attestations',
    sub: 'Documents générés au format PDF, envoyés par e-mail.',
    groups: [
      {
        title: 'Relevés de compte',
        items: [
          {
            icon: 'document-text-outline',
            label: 'Août 2026',
            sub: '32 opérations',
            value: 'PDF',
            successTitle: 'Relevé envoyé',
            successBody: 'Le relevé d’août 2026 a été envoyé à votre adresse e-mail.'
          },
          {
            icon: 'document-text-outline',
            label: 'Juillet 2026',
            sub: '28 opérations',
            value: 'PDF',
            successTitle: 'Relevé envoyé',
            successBody: 'Le relevé de juillet 2026 a été envoyé à votre adresse e-mail.'
          },
          {
            icon: 'calendar-outline',
            label: 'Période personnalisée',
            sub: 'Choisir des dates',
            successTitle: 'Relevé demandé',
            successBody: 'Votre relevé sur mesure sera disponible dans quelques minutes.'
          }
        ]
      },
      {
        title: 'Attestations',
        items: [
          {
            icon: 'shield-checkmark-outline',
            label: 'Attestation de compte',
            sub: 'Justificatif bancaire',
            successTitle: 'Attestation prête',
            successBody: 'Votre attestation de compte a été générée et envoyée par e-mail.'
          },
          {
            icon: 'receipt-outline',
            label: 'Justificatif d’opération',
            sub: 'Reçu d’un transfert',
            successTitle: 'Reçu envoyé',
            successBody: 'Le justificatif a été envoyé par e-mail.'
          }
        ]
      }
    ]
  },
  {
    id: 'security',
    title: 'Sécurité',
    sub: 'Protégez votre portefeuille et vos appareils.',
    groups: [
      {
        title: 'Accès',
        items: [
          {
            icon: 'lock-closed-outline',
            label: 'Changer le code secret',
            sub: 'Dernière modification en juin'
          },
          {
            icon: 'finger-print-outline',
            label: 'Connexion biométrique',
            sub: 'Face ID activé',
            value: 'Activée',
            valueColor: '#0E8F63'
          },
          {
            icon: 'chatbubble-outline',
            label: 'Double authentification',
            sub: 'Code SMS à chaque connexion',
            value: 'Activée',
            valueColor: '#0E8F63'
          }
        ]
      },
      {
        title: 'Appareils connectés',
        items: [
          {
            icon: 'phone-portrait-outline',
            label: 'iPhone 14 · Ouagadougou',
            sub: 'Cet appareil · actif'
          },
          {
            icon: 'tablet-portrait-outline',
            label: 'iPad · Bobo-Dioulasso',
            sub: 'Dernier accès il y a 6 jours',
            value: 'Retirer',
            valueColor: '#B4472A',
            successTitle: 'Appareil retiré',
            successBody: 'L’iPad n’a plus accès à votre compte.'
          }
        ]
      }
    ]
  },
  {
    id: 'limits',
    title: 'Plafonds',
    sub: 'Plafonds réglementaires UEMOA selon votre niveau de vérification.',
    groups: [
      {
        title: 'Niveau 2 · vérifié',
        items: [
          {
            icon: 'arrow-down-outline',
            label: 'Solde maximum',
            sub: 'Encours autorisé',
            value: '2 000 000 F'
          },
          {
            icon: 'arrow-up-outline',
            label: 'Transfert par opération',
            sub: 'Wallet à wallet',
            value: '500 000 F'
          },
          {
            icon: 'calendar-outline',
            label: 'Cumul mensuel',
            sub: 'Toutes opérations',
            value: '5 000 000 F'
          },
          {
            icon: 'cash-outline',
            label: 'Retrait cash par jour',
            sub: 'Chez un agent',
            value: '400 000 F'
          }
        ]
      }
    ],
    ctaLabel: 'Demander un relèvement',
    ctaSuccessTitle: 'Demande transmise',
    ctaSuccessBody:
      'Votre demande de relèvement de plafonds est en cours d’examen. Réponse sous 48 h.'
  },
  {
    id: 'referral',
    title: 'Parrainage',
    sub: 'Gagnez 1 000 F par filleul qui effectue sa première opération.',
    groups: [
      {
        title: 'Votre code',
        items: [
          {
            icon: 'ticket-outline',
            label: 'AMINATA226',
            sub: 'Partagez-le à vos proches',
            value: 'Copier',
            successTitle: 'Code partagé',
            successBody: 'Votre code de parrainage a été partagé.'
          }
        ]
      },
      {
        title: 'Vos filleuls',
        items: [
          {
            icon: 'person-outline',
            label: 'Ibrahim S.',
            sub: 'Première opération faite',
            value: '+1 000 F',
            valueColor: '#0E8F63'
          },
          {
            icon: 'person-outline',
            label: 'Fatou K.',
            sub: 'En attente d’activation',
            value: 'En cours'
          },
          {
            icon: 'person-outline',
            label: 'Moussa D.',
            sub: 'Première opération faite',
            value: '+1 000 F',
            valueColor: '#0E8F63'
          }
        ]
      }
    ]
  },
  {
    id: 'support',
    title: 'Assistance',
    sub: 'Une équipe joignable 24 h/24, 7 j/7.',
    groups: [
      {
        title: 'Nous joindre',
        items: [
          {
            icon: 'chatbubbles-outline',
            label: 'Chat dans l’application',
            sub: 'Réponse en moins de 2 min'
          },
          {
            icon: 'call-outline',
            label: 'Appeler le 80 00 11 22',
            sub: 'Appel gratuit'
          },
          {
            icon: 'mail-outline',
            label: 'Écrire par e-mail',
            sub: 'Réponse sous 24 h'
          }
        ]
      },
      {
        title: 'Questions fréquentes',
        items: [
          {
            icon: 'help-circle-outline',
            label: 'Je n’ai pas reçu mon transfert',
            sub: 'Délais et vérifications'
          },
          {
            icon: 'help-circle-outline',
            label: 'Retrouver un code de retrait',
            sub: 'Validité 2 heures'
          },
          {
            icon: 'help-circle-outline',
            label: 'Contester une opération',
            sub: 'Procédure de réclamation'
          }
        ]
      }
    ]
  },
  {
    id: 'notifications',
    title: 'Notifications',
    sub: 'Alertes de compte et messages de service.',
    groups: [
      {
        title: "Aujourd'hui",
        items: [
          {
            icon: 'arrow-down-outline',
            label: 'Dépôt reçu',
            sub: 'Agent Zone 4 · 11:20',
            value: '+150 000 F',
            valueColor: '#0E8F63'
          },
          {
            icon: 'information-circle-outline',
            label: 'Plafonds relevés',
            sub: 'Votre niveau 2 est validé'
          }
        ]
      },
      {
        title: 'Cette semaine',
        items: [
          {
            icon: 'flash-outline',
            label: 'Facture SONABEL disponible',
            sub: 'Échéance le 12 septembre'
          },
          {
            icon: 'shield-outline',
            label: 'Nouvelle connexion',
            sub: 'iPhone 14 · Ouagadougou'
          }
        ]
      }
    ]
  }
];
