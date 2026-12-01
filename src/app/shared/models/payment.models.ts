/** Contrats alignés Product → Journey → Steps → PaymentOrder (Paiement 2). */

export type AccessChannel = 'MOBILE' | 'GAB' | 'USSD' | 'BACKOFFICE';

export type PaymentOrderStatus =
  | 'CREATED'
  | 'VALIDATING'
  | 'PENDING_AUTHENTICATION'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'FAILED'
  | 'PENDING'
  | 'UNKNOWN'
  | 'CANCELLED';

export type StepType =
  | 'ACCOUNT_SELECTOR'
  | 'BENEFICIARY_SELECTOR'
  | 'FORM'
  | 'MONEY'
  | 'TEXT'
  | 'NUMBER'
  | 'PHONE'
  | 'EMAIL'
  | 'DATE'
  | 'SELECT'
  | 'RADIO'
  | 'CHECKBOX'
  | 'SUMMARY'
  | 'OTP'
  | 'PIN'
  | 'RESULT'
  | 'DOCUMENT'
  | 'CONFIRMATION'
  | string;

export type FieldType =
  | 'TEXT'
  | 'NUMBER'
  | 'MONEY'
  | 'PHONE'
  | 'EMAIL'
  | 'DATE'
  | 'SELECT'
  | 'RADIO'
  | 'CHECKBOX'
  | string;

import type { GatewayField } from '@payment2/gateway-core';

/** Alias rendu parcours — même forme que {@link GatewayField} (gateway-core). */
export type JourneyField = GatewayField;

export interface JourneyStep {
  code: string;
  type: StepType;
  title?: string;
  fields?: JourneyField[];
  meta?: Record<string, unknown>;
}

export interface ProductJourney {
  productCode: string;
  name: string;
  journeyCode: string;
  version: number;
  steps: JourneyStep[];
}

/**
 * Produit publié du catalogue payment-2 — `CatalogDeServiceResponse` de
 * `GET /api/v1/admin/catalog-services/published`. `name` et `description` sont
 * déjà résolus selon l'`Accept-Language` de l'appel.
 */
export interface CatalogProduct {
  id?: string;
  code: string;
  name?: string | null;
  description?: string | null;
  categoryCode?: string | null;
  categoryName?: string | null;
  status?: string | null;
  currentVersion?: string | null;
}

/**
 * Casting de la version publiée — `CatalogProductCastingResponse` de
 * `GET /api/v1/admin/catalog-services/published/{code}/casting`. Seule source du
 * `journeyCode` réel d'un produit, que l'app ne peut pas déduire de son code.
 */
export interface CatalogProductCasting {
  productCode: string;
  version?: string | null;
  workflowKey?: string | null;
  journeyCode?: string | null;
  supportedChannels?: string[] | null;
  defaultChannel?: string | null;
  bindings?: Array<Record<string, unknown>> | null;
  /** Rails autorisés par rôle (`SOURCE`, `DESTINATION`) et rail par défaut. */
  participants?: Array<{ role?: string | null; providerCode?: string | null; default?: boolean | null }> | null;
}

export interface MoneyAmount {
  value: number;
  currency: string;
}

export interface PaymentParty {
  type: string;
  accountId?: string;
  identifier?: string;
  label?: string;
}

export interface CreatePaymentOrderRequest {
  productCode: string;
  journeyCode: string;
  source?: PaymentParty;
  beneficiary?: PaymentParty;
  amount?: MoneyAmount;
  channel?: AccessChannel;
  parameters?: Record<string, unknown>;
}

export interface PaymentOrder {
  paymentOrderId: string;
  productCode?: string;
  journeyCode?: string;
  status: PaymentOrderStatus;
  amount?: MoneyAmount;
  createdAt?: string;
  message?: string;
}

export interface NormalizedError {
  code: string;
  message: string;
  technical: boolean;
  retryable: boolean;
}

export interface PluginRegistryEntry {
  id: string;
  enabled: boolean;
  version: string;
  menu?: { label: string; icon: string; route?: string };
}

export interface MobileConfig {
  plugins: PluginRegistryEntry[];
}

export interface HistoryItem {
  paymentOrderId: string;
  productCode: string;
  label: string;
  amount: MoneyAmount;
  status: PaymentOrderStatus;
  createdAt: string;
}

/** Évite d'afficher UNKNOWN/PENDING comme un échec. */
export function isAmbiguousStatus(status: PaymentOrderStatus): boolean {
  return status === 'PENDING' || status === 'UNKNOWN' || status === 'PROCESSING' || status === 'VALIDATING';
}

export function isFailureStatus(status: PaymentOrderStatus): boolean {
  return status === 'FAILED' || status === 'CANCELLED';
}

export function statusLabel(status: PaymentOrderStatus): string {
  switch (status) {
    case 'SUCCESS':
      return 'Réussi';
    case 'FAILED':
      return 'Échoué';
    case 'CANCELLED':
      return 'Annulé';
    case 'PENDING_AUTHENTICATION':
      return 'Authentification requise';
    case 'PENDING':
    case 'UNKNOWN':
    case 'PROCESSING':
    case 'VALIDATING':
      return 'En cours de vérification';
    case 'CREATED':
      return 'Créé';
    default:
      return status;
  }
}
