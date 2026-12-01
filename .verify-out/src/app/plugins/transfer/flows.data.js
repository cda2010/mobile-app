"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TRANSFER_FLOWS = void 0;
/**
 * L'envoi d'argent ne figure plus ici : il est servi par `/tabs/transfer`, piloté
 * par le produit `ACCOUNT_TRANSFER` de payment-2. Seule la demande d'argent, qui
 * n'a pas encore d'équivalent backend, reste un flow shell.
 */
exports.TRANSFER_FLOWS = [
    {
        id: 'request',
        flow: {
            title: 'Demander de l’argent',
            sub: 'Le contact reçoit un lien de paiement par SMS',
            chips: ['Par SMS', 'Par QR', 'Par lien'],
            contacts: true,
            label: 'MONTANT DEMANDÉ',
            feeRate: 0,
            feeNote: 'Aucun frais pour vous',
            delay: 'le contact est notifié aussitôt',
            delayShort: 'Notification immédiate',
            okTitle: 'Demande envoyée'
        },
        limit: { used: 3, max: 10, verb: 'demandes envoyées aujourd’hui' },
        successBody: ({ amount, contactName, formatFcfa }) => `Une demande de ${formatFcfa(amount)} a été envoyée à ${contactName}.`
    }
];
