import type { MoneyFlowRegistration } from '../../core/money-flow';

export const SAVINGS_FLOWS: MoneyFlowRegistration[] = [
  {
    id: 'savings',
    flow: {
      title: 'Épargne programmée',
      sub: 'Un versement automatique chaque mois',
      chips: ['Mensuel', 'Hebdomadaire', 'Quotidien'],
      contacts: false,
      label: 'MONTANT DU VERSEMENT',
      feeRate: 0,
      feeNote: 'Retrait libre après 3 mois',
      delay: 'premier prélèvement le 30/09',
      delayShort: 'Le 30/09',
      okTitle: 'Épargne programmée',
      partyLabel: "Contrat d'épargne",
      partyName: 'Épargne Tontine',
      partySub: 'Versement automatique mensuel',
      partyIcon: 'leaf-outline'
    },
    limit: { used: 75000, max: 500000, verb: 'épargnés cette année' },
    successBody: ({ amount, formatFcfa }) =>
      `Versement automatique de ${formatFcfa(amount)} programmé. Premier prélèvement le 30/09.`
  }
];
