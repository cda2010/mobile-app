import { formatFcfa } from './format';
import { CorisTx } from './transactions';
import { GatewayTransactionSummary, isResumableStatus } from '../../shared/models/gateway.models';

const INFLOW_TYPES = new Set(['CASH_IN', 'REMITTANCE_RECEIVE']);

/**
 * Ce qu'un plugin déclare sur le produit d'une ligne — satisfait par le registre
 * de capabilities, sans que le mapper dépende du core plugin.
 */
export interface ProductUiHints {
  route?: string;
  icon?: string;
}

/**
 * Mappe une ligne gateway → modèle UI historique / activité récente.
 *
 * Libellés (`title` / `subtitle` / `productLabel`) : fournis par le backend
 * (Accept-Language) — aucun formatage narrative côté mobile.
 */
export function mapGatewayTx(
  tx: GatewayTransactionSummary,
  hints: (productCode: string) => ProductUiHints | undefined
): CorisTx {
  const product = (tx.catalogServiceCode || tx.serviceType || '').toUpperCase();
  const amount = Number(tx.amount ?? 0);
  const inflow =
    INFLOW_TYPES.has(product) || INFLOW_TYPES.has(String(tx.serviceType || '').toUpperCase());
  const created = tx.createdAt ? new Date(tx.createdAt) : new Date();
  const declared = hints(product);
  const icon = declared?.icon || iconFor(product, inflow);
  const ctx = flattenContext(tx);
  const productLabel = (tx.productLabel || product || '—').trim();
  const title = (tx.title || productLabel).trim();
  const sub = (tx.subtitle || '').trim() || whenLong(created);

  const draft = buildReplayDraft(tx, ctx);
  const replay = declared?.route
    ? {
        route: declared.route,
        draft: Object.keys(draft).length ? draft : undefined
      }
    : undefined;
  const agentDisplay =
    (tx.agentDisplay || '').trim() || resolveAgentDisplay(ctx) || undefined;

  return {
    id: tx.paymentId,
    icon,
    title,
    sub,
    amount: `${inflow ? '+' : '−'}${formatFcfa(Math.abs(amount))}`,
    inflow,
    type: productLabel,
    productCode: product || undefined,
    when: whenLong(created),
    whenIso: created.toISOString(),
    ref: tx.paymentId,
    account: String(tx.provider || tx.providerReference || '—'),
    status: (tx.statusLabel || tx.status || '—').trim(),
    statusCode: (tx.status || '').toUpperCase() || undefined,
    agentDisplay,
    rawAmount: amount,
    replay,
    resumable: isResumableStatus(tx.status)
  };
}

/** Repli local si le résumé gateway n’a pas encore `agentDisplay`. */
function resolveAgentDisplay(ctx: Record<string, unknown>): string | null {
  const libelle = firstStr(
    ctx['agentUniteLibelle'],
    ctx['agentName'],
    ctx['agentLabel'],
    ctx['uniteLabel'],
    ctx['agencyName'],
    ctx['agentFseLibelle']
  );
  const code = firstStr(ctx['agentCode'], ctx['agentAliasCode']);
  const display = firstStr(ctx['agentUniteDisplay']);
  if (libelle && code && !libelle.includes(code)) return `${libelle} (${code})`;
  if (libelle) return libelle;
  if (display) return display;
  if (code) return code;
  return null;
}

function firstStr(...vals: unknown[]): string | null {
  for (const v of vals) {
    if (v == null) continue;
    const s = String(v).trim();
    if (s) return s;
  }
  return null;
}

/** Fusionne colonnes résumé + contexte sanitizé (le contexte prime sur les doublons). */
function flattenContext(tx: GatewayTransactionSummary): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (tx.amount != null) out['amount'] = tx.amount;
  if (tx.currency) out['currency'] = tx.currency;
  if (tx.phoneNumber) out['phoneNumber'] = tx.phoneNumber;
  if (tx.provider) out['provider'] = tx.provider;
  if (tx.customerReference) out['customerReference'] = tx.customerReference;
  const ctx = tx.context;
  if (ctx && typeof ctx === 'object') {
    for (const [k, v] of Object.entries(ctx)) {
      if (v != null && v !== '') out[k] = v;
    }
  }
  return out;
}

/** Corps de démarrage / réponses à réinjecter dans le nouveau parcours. */
function buildReplayDraft(
  tx: GatewayTransactionSummary,
  ctx: Record<string, unknown>
): Record<string, unknown> {
  const draft: Record<string, unknown> = { ...ctx };
  if (tx.amount != null && draft['amount'] == null) draft['amount'] = tx.amount;
  if (tx.currency && draft['currency'] == null) draft['currency'] = tx.currency;
  if (tx.phoneNumber && draft['phoneNumber'] == null) draft['phoneNumber'] = tx.phoneNumber;
  if (tx.provider && draft['provider'] == null) draft['provider'] = tx.provider;
  // Ne pas réutiliser la référence client d'origine (unicité / traçabilité).
  delete draft['customerReference'];
  return draft;
}

/**
 * Repli quand aucun plugin chargé ne déclare d'icône : le sens du mouvement
 * reste lisible, y compris pour un produit sans plugin (dépôt en agence…).
 */
function iconFor(product: string, inflow: boolean): string {
  if (product.includes('CASH')) return 'cash-outline';
  if (product.includes('BILL') || product.includes('FACTURE')) return 'receipt-outline';
  if (product.includes('AIRTIME')) return 'phone-portrait-outline';
  if (product.includes('QR')) return 'qr-code-outline';
  if (product.includes('REMITTANCE')) return 'earth-outline';
  if (product.includes('SWIFT') || product.includes('RTGS')) return 'business-outline';
  return inflow ? 'arrow-down-outline' : 'arrow-up-outline';
}

function whenLong(d: Date): string {
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
