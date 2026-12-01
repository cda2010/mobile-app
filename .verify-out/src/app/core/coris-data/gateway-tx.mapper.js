"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapGatewayTx = mapGatewayTx;
const format_1 = require("./format");
const gateway_models_1 = require("../../shared/models/gateway.models");
const INFLOW_TYPES = new Set(['CASH_IN', 'REMITTANCE_RECEIVE']);
/**
 * Mappe une ligne gateway → modèle UI historique / activité récente.
 *
 * `hints` est injecté plutôt que déduit : c'est le registre de capabilities qui
 * sait quel plugin sert quel produit, le mapper ne connaît aucun code produit.
 */
function mapGatewayTx(tx, hints) {
    const product = (tx.catalogServiceCode || tx.serviceType || '').toUpperCase();
    const amount = Number(tx.amount ?? 0);
    const inflow = INFLOW_TYPES.has(product) || INFLOW_TYPES.has(String(tx.serviceType || '').toUpperCase());
    const created = tx.createdAt ? new Date(tx.createdAt) : new Date();
    const title = tx.catalogServiceCode || tx.provider || tx.serviceType || 'Opération';
    const status = statusFr(tx.status);
    const declared = hints(product);
    const icon = declared?.icon || iconFor(product, inflow);
    const replay = declared?.route ? { route: declared.route } : undefined;
    return {
        id: tx.paymentId,
        icon,
        title,
        sub: `${status} · ${timeShort(created)}`,
        amount: `${inflow ? '+' : '−'}${(0, format_1.formatFcfa)(Math.abs(amount))}`,
        inflow,
        type: product || 'Opération',
        when: whenLong(created),
        whenIso: created.toISOString(),
        ref: tx.paymentId,
        account: tx.provider || tx.providerReference || '—',
        status,
        statusCode: (tx.status || '').toUpperCase() || undefined,
        rawAmount: amount,
        replay,
        resumable: (0, gateway_models_1.isResumableStatus)(tx.status)
    };
}
/**
 * Repli quand aucun plugin chargé ne déclare d'icône : le sens du mouvement
 * reste lisible, y compris pour un produit sans plugin (dépôt en agence…).
 */
function iconFor(product, inflow) {
    if (product.includes('CASH'))
        return 'cash-outline';
    return inflow ? 'arrow-down-outline' : 'arrow-up-outline';
}
function statusFr(status) {
    switch ((status || '').toUpperCase()) {
        case 'SUCCESS':
            return 'Validée';
        case 'FAILED':
            return 'Échouée';
        case 'CANCELLED':
            return 'Annulée';
        case 'EXPIRED':
            return 'Expirée';
        case 'WAITING_APPROVAL':
            return 'En validation';
        case 'AWAITING_USER_INPUT':
            return 'En attente';
        case 'OTP_REQUIRED':
            return 'Code à saisir';
        case 'RETURNED_FOR_CORRECTION':
            return 'À corriger';
        case 'PROCESSING':
        case 'PENDING':
            return 'En cours';
        default:
            return status || '—';
    }
}
function timeShort(d) {
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
function whenLong(d) {
    return d.toLocaleString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}
