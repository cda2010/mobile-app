/** Contrat Product Gateway `/api/v1/gateway` — aligné payment-2. */

import type {
  GatewayField,
  GatewayProductField,
  IntegrationScreen,
  IntegrationScreenAction,
  IntegrationScreenType,
  StartProductRequest
} from '@payment2/gateway-core';

export type {
  GatewayField,
  GatewayProductField,
  IntegrationScreen,
  IntegrationScreenAction,
  IntegrationScreenType,
  StartProductRequest
};

export {
  isResumableStatus,
  screenPaymentId,
  screenStatus
} from '@payment2/gateway-core';

export interface GatewayBiller {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  logoUrl?: string | null;
  actif: boolean;
  defaultCurrency?: string | null;
  ordreAffichage?: number | null;
  categoryCode?: string | null;
  categoryLabel?: string | null;
  productCount?: number;
  providerCode?: string | null;
}

export interface GatewayBillerCategory {
  code: string;
  label: string;
  sortOrder: number;
  billerCount: number;
}

export interface GatewayBillerPage {
  items: GatewayBiller[];
  page: number;
  size: number;
  total: number;
  hasMore: boolean;
}

/** Item catalogue normalisé (présentation shell). */
export interface GatewayCatalogItem {
  id: string;
  label: string;
  sub?: string | null;
  icon?: string | null;
  value?: string | null;
  meta?: Record<string, unknown> | null;
}

/** Section catalogue pilotée par payment-2 (`configuration.presentation`). */
export interface GatewayCatalogSection {
  id: string;
  displayKind: string;
  dataSource?: string | null;
  title?: string | null;
  bindsTo?: string | null;
  searchable?: boolean;
  pageable?: boolean;
  hasMore?: boolean;
  loading?: boolean;
  selectedId?: string | null;
  items: GatewayCatalogItem[];
}

export interface GatewayCatalogLayout {
  version: number;
  productCode: string;
  journeyCode?: string | null;
  channel?: string | null;
  sections: GatewayCatalogSection[];
}

export interface GatewayBillerProduct {
  id: string;
  billerId: string;
  billerCode: string;
  code: string;
  name: string;
  description?: string | null;
  actif: boolean;
  lookupMode?: string | null;
  amountPolicy?: string | null;
  journeyCode?: string | null;
  /** OPEN_BILLS | PREPAID — parcours client produit. */
  minAmount?: number | null;
  maxAmount?: number | null;
  allowOverpay?: boolean;
  ordreAffichage?: number | null;
  lookupFields?: GatewayProductField[] | null;
  confirmFields?: GatewayProductField[] | null;
  amountFields?: GatewayProductField[] | null;
}

export interface StartBillPaymentRequest {
  currency?: string;
  customerReference?: string;
  billerCode: string;
  productCode: string;
  subscriberReference?: string;
  billReference?: string;
  amount?: number;
  idempotencyKey?: string;
  channel?: string;
  accessChannel?: string;
  payProvider?: string;
  phoneNumber?: string;
  [key: string]: unknown;
}

/** Champ dynamique déclaré sur un participant transfert (`beneficiaryFields`). */
export interface TransferParticipantField {
  name: string;
  label?: string | null;
  type?: string | null;
  required?: boolean | null;
  placeholder?: string | null;
  pattern?: string | null;
  options?: string[] | null;
}

/** GET /gateway/transfer-destinations — participants émetteurs / récepteurs. */
export interface GatewayTransferDestination {
  code: string;
  name?: string | null;
  participantKind?: string | null;
  canEmit?: boolean | null;
  canReceive?: boolean | null;
  minAmount?: number | null;
  maxAmount?: number | null;
  ordreAffichage?: number | null;
  /** Schéma FSE / carnet — champs destinataire selon le participant. */
  beneficiaryFields?: TransferParticipantField[] | null;
  providerId?: string | null;
}

/** Ligne historique — GET /gateway/transactions */
export interface GatewayTransactionSummary {
  paymentId: string;
  provider?: string | null;
  serviceType?: string | null;
  catalogServiceCode?: string | null;
  amount?: number | null;
  currency?: string | null;
  status?: string | null;
  currentStep?: string | null;
  providerReference?: string | null;
  customerReference?: string | null;
  phoneNumber?: string | null;
  errorCode?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  completedAt?: string | null;
  /** Libellé principal formaté serveur (Accept-Language). */
  title?: string | null;
  /** Sous-ligne formatée serveur. */
  subtitle?: string | null;
  /** Nom produit localisé. */
  productLabel?: string | null;
  /** Statut localisé. */
  statusLabel?: string | null;
  /** Point agent / agence (détail opération). */
  agentDisplay?: string | null;
  /**
   * Champs métier sanitizés — rejeu d'un nouveau paiement (étapes préremplies).
   * Ne pas s'en servir pour composer le titre (déjà dans {@link title}).
   */
  context?: Record<string, unknown> | null;
}

export interface GatewayTransactionPage {
  items: GatewayTransactionSummary[];
  page: number;
  size: number;
  total: number;
  hasMore: boolean;
}

