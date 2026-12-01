"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatAmount = formatAmount;
exports.formatFcfa = formatFcfa;
/** Ported from app/src/data/format.ts */
function formatAmount(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
function formatFcfa(n) {
    return `${formatAmount(n)} F`;
}
