import type { MoneyFlowRegistration } from '../../core/money-flow';

export const WALLET_BANK_FLOWS: MoneyFlowRegistration[] = [
  {
    id: 'w2b',
    flow: {
      title: 'Wallet ↔ compte bancaire',
      sub: 'Instantané et gratuit entre vos comptes',
      chips: ['Wallet → banque', 'Banque → wallet'],
      contacts: false,
      label: 'MONTANT À TRANSFÉRER',
      feeRate: 0,
      feeNote: 'Gratuit, instantané',
      delay: 'crédité immédiatement',
      delayShort: 'Immédiat',
      okTitle: 'Transfert effectué',
      partyLabel: 'Compte crédité',
      partyName: 'Compte courant · ••• 4021',
      partySub: 'Coris Bank International',
      partyIcon: 'business-outline'
    },
    limit: { used: 340000, max: 2000000, verb: 'transférés ce mois' },
    successBody: ({ amount, w2bReversed, formatFcfa }) =>
      `${formatFcfa(amount)} transférés ${
        w2bReversed
          ? 'de votre compte courant vers votre portefeuille.'
          : 'de votre portefeuille vers votre compte courant.'
      }`
  }
];
