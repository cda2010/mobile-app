"use strict";
/** Contrats alignés Product → Journey → Steps → PaymentOrder (Paiement 2). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAmbiguousStatus = isAmbiguousStatus;
exports.isFailureStatus = isFailureStatus;
exports.statusLabel = statusLabel;
/** Évite d'afficher UNKNOWN/PENDING comme un échec. */
function isAmbiguousStatus(status) {
    return status === 'PENDING' || status === 'UNKNOWN' || status === 'PROCESSING' || status === 'VALIDATING';
}
function isFailureStatus(status) {
    return status === 'FAILED' || status === 'CANCELLED';
}
function statusLabel(status) {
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
