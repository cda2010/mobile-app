"use strict";
/** Contrat Product Gateway `/api/v1/gateway` — aligné payment-2. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.screenPaymentId = screenPaymentId;
exports.screenStatus = screenStatus;
exports.isResumableStatus = isResumableStatus;
function screenPaymentId(screen) {
    const id = screen?.meta?.['paymentId'];
    return typeof id === 'string' && id.trim() ? id : null;
}
function screenStatus(screen) {
    const status = screen?.meta?.['status'];
    return typeof status === 'string' && status.trim() ? status : null;
}
/**
 * Statuts où payment-2 attend encore une action du client : le paiement reste
 * ouvert et son écran courant peut être rejoué (`GET /gateway/payments/{id}`).
 * C'est notamment l'état d'une opération dont le circuit de validation est clos.
 */
const RESUMABLE_STATUSES = new Set([
    'AWAITING_USER_INPUT',
    'OTP_REQUIRED',
    'RETURNED_FOR_CORRECTION'
]);
function isResumableStatus(statusCode) {
    return RESUMABLE_STATUSES.has((statusCode || '').toUpperCase());
}
