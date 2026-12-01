import type { MoneyFlowRegistration } from '../../core/money-flow';

/** Flow marchand (si ouvert via `/flow?id=merchant`) — le parcours UI principal reste `/qr`. */
export const MERCHANT_FLOWS: MoneyFlowRegistration[] = [
  {
    id: 'merchant',
    flow: {
      title: 'Payer un marchand',
      sub: 'Alimentation Wend-Kuuni · code 4471',
      chips: ['Wallet', 'Compte courant'],
      contacts: false,
      label: 'MONTANT À PAYER',
      feeRate: 0,
      feeNote: 'Aucun frais pour le client',
      delay: 'confirmation immédiate au marchand',
      delayShort: 'Immédiat',
      okTitle: 'Paiement accepté',
      partyLabel: 'Marchand',
      partyName: 'Alimentation Wend-Kuuni',
      partySub: 'Code marchand 4471 · Ouagadougou',
      partyIcon: 'storefront-outline'
    },
    limit: { used: 87400, max: 1000000, verb: 'payés ce mois' },
    successBody: ({ amount, formatFcfa }) =>
      `${formatFcfa(amount)} payés à Alimentation Wend-Kuuni. Le marchand reçoit la confirmation.`
  }
];
