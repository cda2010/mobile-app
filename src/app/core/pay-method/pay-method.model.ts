import type { ClientAccountView } from '../accounts/client-account.model';

/** Rôle casting : d’où part l’argent (SOURCE) vs comment on paie (PAYER). */
export type FundingRole = 'SOURCE' | 'PAYER';

/** Statut d’une option de financement. */
export type FundingStatus = 'OK' | 'INSUFFICIENT' | 'UNLINKED';

/**
 * Option unifiée compte / moyen — alimente `cm-funding-source`.
 * `providerCode` = rail soumis (payProvider / sourceRail).
 */
export interface FundingOption {
  /** Clé stable UI (accountId ou providerCode). */
  id: string;
  providerCode: string;
  label: string;
  sub?: string;
  icon?: string;
  status: FundingStatus;
  account?: ClientAccountView;
  castingDefault?: boolean;
}

/** Ancien nom — alias de {@link FundingOption}. */
export type PayMethodOption = FundingOption;
export type PayMethodStatus = FundingStatus;

/** Sélection émise par la carte (compte + rail pour le parcours provider). */
export interface FundingSelection {
  accountId?: string;
  providerCode: string;
  rail: string;
}

export interface ResolveFundingInput {
  role: FundingRole;
  /** Participants / rails acceptés (casting ou présentation). */
  participants?: Array<{
    code: string;
    label?: string;
    sub?: string;
    icon?: string;
    castingDefault?: boolean;
  }>;
  /** Comptes débitables ; défaut = ClientAccountsService.debitable(). */
  accounts?: ClientAccountView[];
  amount?: number | null;
  activeRail?: string | null;
  lastUsedRail?: string | null;
  /**
   * PAYER : n’affiche que les rails avec compte lié.
   * SOURCE : si true et rails fournis, filtre ; élargit si ≤1 résultat.
   */
  requireLinkedAccount?: boolean;
}

/** @deprecated Prefer ResolveFundingInput. */
export type ResolvePayMethodsInput = Omit<ResolveFundingInput, 'role'> & {
  participants: NonNullable<ResolveFundingInput['participants']>;
  accounts: ClientAccountView[];
};
