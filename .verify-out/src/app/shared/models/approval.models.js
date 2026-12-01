"use strict";
/**
 * Circuit d'approbation — miroir de `ApprovalDtos` (payment-2, `/api/v1/approvals`).
 * Une transaction `WAITING_APPROVAL` possède une instance d'approbation composée
 * de niveaux successifs, chacun collectant N validations parmi un groupe candidat.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.WAITING_APPROVAL_STATUS = void 0;
exports.isWaitingApproval = isWaitingApproval;
exports.stepState = stepState;
exports.stepStateLabel = stepStateLabel;
exports.stepStateIcon = stepStateIcon;
exports.candidateGroupCodes = candidateGroupCodes;
exports.humanizeRoleCode = humanizeRoleCode;
/** Statut de paiement gateway signifiant « en attente de validation ». */
exports.WAITING_APPROVAL_STATUS = 'WAITING_APPROVAL';
/** Vrai si la transaction est suspendue à un circuit d'approbation. */
function isWaitingApproval(statusCode) {
    return (statusCode || '').toUpperCase() === exports.WAITING_APPROVAL_STATUS;
}
function stepState(step, currentLevel) {
    const status = (step.status || '').toUpperCase();
    if (status === 'APPROVED')
        return 'done';
    if (status === 'REJECTED' || status === 'INVALIDATED')
        return 'rejected';
    if (status === 'SKIPPED')
        return 'skipped';
    if (status === 'WAITING')
        return 'current';
    // PENDING : en cours seulement si le moteur pointe sur ce niveau.
    return currentLevel != null && step.levelNumber === currentLevel ? 'current' : 'upcoming';
}
/** Libellé FR d'un niveau — clé i18n traduite côté template. */
function stepStateLabel(state) {
    switch (state) {
        case 'done':
            return 'Validé';
        case 'current':
            return 'En attente';
        case 'rejected':
            return 'Refusé';
        case 'skipped':
            return 'Ignoré';
        default:
            return 'À venir';
    }
}
/** Icône Ionicons associée à l'état d'un niveau. */
function stepStateIcon(state) {
    switch (state) {
        case 'done':
            return 'checkmark-outline';
        case 'current':
            return 'time-outline';
        case 'rejected':
            return 'close-outline';
        case 'skipped':
            return 'remove-outline';
        default:
            return 'ellipse-outline';
    }
}
/**
 * `candidateGroups` est une liste de codes rôle séparés par virgules
 * (ex. `CHEF_AGENCE,RESPONSABLE_OPERATIONS`).
 */
function candidateGroupCodes(candidateGroups) {
    return (candidateGroups || '')
        .split(',')
        .map((g) => g.trim())
        .filter((g) => !!g);
}
/**
 * Repli lisible pour un code rôle sans traduction : `RESPONSABLE_OPERATIONS`
 * → `Responsable operations`. Les codes connus passent par l'i18n.
 */
function humanizeRoleCode(code) {
    const words = code.replace(/[_-]+/g, ' ').trim().toLowerCase();
    return words ? words.charAt(0).toUpperCase() + words.slice(1) : code;
}
