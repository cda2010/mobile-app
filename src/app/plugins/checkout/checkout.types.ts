/** Contrat d’appel du tool checkout — indépendant des features. */

export interface CheckoutRow {
  k: string;
  v: string;
}

export interface CheckoutRequest {
  /** Plugin feature appelant (`fuel-card`, `meal-ticket`…). */
  pluginId: string;
  /** Intention métier (`recharge`, `topup`, `pay`…). */
  intent: string;
  amount: number;
  title: string;
  subtitle?: string;
  /** Corps de l’écran succès. */
  successBody: string;
  successTitle?: string;
  rows?: CheckoutRow[];
  fee?: number;
  /** Libellé compte débité. */
  accountLabel?: string;
  partyLabel?: string;
  partyName?: string;
  partySub?: string;
  partyIcon?: string;
  /** Route de retour après succès / annulation. */
  returnTo: string;
  /** Données opaque pour le commit / events. */
  payload?: Record<string, unknown>;
  /**
   * Exécuté après PIN OK, avant l’écran succès.
   * C’est ici que la feature applique le côté métier (recharge, débit…).
   */
  commit?: () => void | Promise<void>;
}

export interface CheckoutSession extends CheckoutRequest {
  id: string;
  createdAt: number;
}
