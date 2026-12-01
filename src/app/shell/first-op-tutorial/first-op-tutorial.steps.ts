export type FirstOpContext = 'transfer' | 'bills';

export interface FirstOpStep {
  id: string;
  /** Sélecteur `[data-tour="…"]` — si absent, tooltip centrée. */
  anchor?: string;
  title: string;
  body: string;
}

export const TRANSFER_STEPS: FirstOpStep[] = [
  {
    id: 'debit',
    anchor: 'tour-debit',
    title: 'Compte à débiter',
    body: 'Choisissez le compte ou le wallet qui paiera le transfert.'
  },
  {
    id: 'destination',
    anchor: 'tour-destination',
    title: 'Destination',
    body: 'Sélectionnez le réseau (Orange, Moov, banque…) ou un bénéficiaire enregistré.'
  },
  {
    id: 'continue',
    anchor: 'tour-continue',
    title: 'Continuer',
    body: 'Quand tout est prêt, appuyez ici pour saisir le montant et confirmer.'
  }
];

export const BILLS_STEPS: FirstOpStep[] = [
  {
    id: 'intro',
    anchor: 'tour-bills-header',
    title: 'Payer une facture',
    body: 'Depuis ici vous réglez SONABEL, ONEA, Canal+ et d’autres facturiers.'
  },
  {
    id: 'catalog',
    anchor: 'tour-bills-catalog',
    title: 'Choisir un facturier',
    body: 'Parcourez la liste ou utilisez la recherche pour trouver votre facturier.'
  },
  {
    id: 'pick',
    anchor: 'tour-bills-catalog',
    title: 'Lancer le paiement',
    body: 'Touchez un facturier : vous saisirez ensuite la référence et le montant.'
  }
];

export function stepsFor(context: FirstOpContext): FirstOpStep[] {
  return context === 'transfer' ? TRANSFER_STEPS : BILLS_STEPS;
}
