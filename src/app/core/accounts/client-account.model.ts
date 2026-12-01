export type ClientAccountKind = 'WALLET' | 'BANK' | 'MERCHANT' | 'SAVINGS';

/**
 * Compte du client — le modèle de données, celui qu'une base saura servir.
 *
 * Rien d'affichage ici : icônes, badges et lignes de détail sont dérivés dans
 * `ClientAccountView`. C'est ce qui permettra de brancher une source distante
 * sans lui demander d'inventer des noms d'icônes.
 */
export interface ClientAccount {
  id: string;
  name: string;
  kind: ClientAccountKind;
  /** Rail payment-2 du compte — `CORIS_MONEY`, `CORIS_BANK`… */
  rail: string;
  /** Numéro attendu par payment-2 au débit, champ `sourceAccount`. */
  number?: string;
  /** Mobile rattaché — le `msisdn` des formulaires wallet. */
  msisdn?: string;
  /** Titulaire — le `accountName` des formulaires bancaires. */
  holder?: string;
  /** Numéro tel qu'on l'affiche, déjà masqué à la source. */
  maskedNumber?: string;
  /** Libellé libre affiché sous le nom (produit, agence, périodicité…). */
  description?: string;
  balance: number;
  currency: string;
  /** Rattaché au profil plutôt que natif de l'app. */
  linked: boolean;
  /** Peut servir de source à un débit. */
  debitable: boolean;
  monthlyCeiling?: number;
  /** Précision affichée en pied de carte (prochain versement, usage…). */
  note?: string;
  /** Compte retenu à l'ouverture et pour un paiement qui n'en nomme pas un autre. */
  defaut?: boolean;
}

/** Projection d'affichage d'un compte — dérivée, jamais stockée. */
export interface ClientAccountView extends ClientAccount {
  /** Alias d'affichage de `balance`, attendu par les écrans. */
  amount: number;
  sub: string;
  icon: string;
  tag: 'Actif' | 'Lié';
  meta: string;
  metaIcon: string;
}

const ICONS: Record<ClientAccountKind, string> = {
  WALLET: 'wallet-outline',
  BANK: 'business-outline',
  MERCHANT: 'storefront-outline',
  SAVINGS: 'leaf-outline'
};

/** Calcule la présentation d'un compte à partir de ses seules données. */
export function toAccountView(account: ClientAccount): ClientAccountView {
  return {
    ...account,
    amount: account.balance,
    sub: account.description || subFor(account),
    icon: ICONS[account.kind],
    tag: account.linked ? 'Lié' : 'Actif',
    meta: metaFor(account),
    metaIcon: metaIconFor(account)
  };
}

function subFor(account: ClientAccount): string {
  return [account.name, account.maskedNumber].filter(Boolean).join(' · ');
}

function metaFor(account: ClientAccount): string {
  if (account.monthlyCeiling) {
    return `Plafond mensuel ${formatInteger(account.monthlyCeiling)} F`;
  }
  if (account.note) {
    return account.note;
  }
  if (account.linked && account.kind === 'BANK') {
    return ['Compte bancaire lié', account.maskedNumber].filter(Boolean).join(' · ');
  }
  return '';
}

function metaIconFor(account: ClientAccount): string {
  if (account.monthlyCeiling) return 'speedometer-outline';
  switch (account.kind) {
    case 'MERCHANT':
      return 'qr-code-outline';
    case 'SAVINGS':
      return 'calendar-outline';
    case 'BANK':
      return account.linked ? 'link-outline' : 'business-outline';
    default:
      return 'information-circle-outline';
  }
}

/** Espace fine insécable, comme le reste des montants de l'app. */
function formatInteger(value: number): string {
  return value.toLocaleString('fr-FR').replace(/\u202f|\s/g, ' ');
}
