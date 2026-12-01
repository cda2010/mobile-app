"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toAccountView = toAccountView;
const ICONS = {
    WALLET: 'wallet-outline',
    BANK: 'business-outline',
    MERCHANT: 'storefront-outline',
    SAVINGS: 'leaf-outline'
};
/** Calcule la présentation d'un compte à partir de ses seules données. */
function toAccountView(account) {
    return {
        ...account,
        amount: account.balance,
        sub: account.description || subFor(account),
        icon: ICONS[account.kind],
        tag: account.linked ? 'Lié' : 'Actif',
        meta: metaFor(account),
        metaIcon: metaIconFor(account)
    };
}
function subFor(account) {
    return [account.name, account.maskedNumber].filter(Boolean).join(' · ');
}
function metaFor(account) {
    if (account.monthlyCeiling) {
        return `Plafond mensuel ${formatInteger(account.monthlyCeiling)} F`;
    }
    if (account.note) {
        return account.note;
    }
    if (account.linked && account.kind === 'BANK') {
        return ['Compte bancaire lié', account.maskedNumber].filter(Boolean).join(' · ');
    }
    return '';
}
function metaIconFor(account) {
    if (account.monthlyCeiling)
        return 'speedometer-outline';
    switch (account.kind) {
        case 'MERCHANT':
            return 'qr-code-outline';
        case 'SAVINGS':
            return 'calendar-outline';
        case 'BANK':
            return account.linked ? 'link-outline' : 'business-outline';
        default:
            return 'information-circle-outline';
    }
}
/** Espace fine insécable, comme le reste des montants de l'app. */
function formatInteger(value) {
    return value.toLocaleString('fr-FR').replace(/\u202f|\s/g, ' ');
}
