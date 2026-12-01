import type { MoneyFlowRegistration } from '../../core/money-flow';

export const AIRTIME_FLOWS: MoneyFlowRegistration[] = [
  {
    id: 'airtime',
    flow: {
      title: 'Crédit & forfaits',
      sub: 'Rechargez votre ligne ou celle d’un proche',
      chips: ['Orange', 'Moov', 'Telecel'],
      contacts: false,
      refLabel: 'Numéro à recharger',
      refIcon: 'phone-portrait-outline',
      refValue: '+226 70 12 34 56',
      label: 'MONTANT DE LA RECHARGE',
      feeRate: 0,
      feeNote: 'Sans frais · crédité immédiatement',
      delay: 'crédité immédiatement',
      delayShort: 'Immédiat',
      okTitle: 'Recharge effectuée'
    },
    limit: { used: 12000, max: 100000, verb: 'rechargés ce mois' },
    successBody: ({ amount, formatFcfa }) =>
      `Recharge de ${formatFcfa(amount)} créditée sur le +226 70 12 34 56.`
  }
];
