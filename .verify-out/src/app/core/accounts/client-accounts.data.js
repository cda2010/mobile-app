"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STATIC_CLIENT_ACCOUNTS = void 0;
/**
 * Comptes du client, en dur — étape transitoire assumée.
 *
 * `ClientAccountsService` est le seul à lire ce tableau : le jour où une base
 * ou une API sert les comptes, ce fichier disparaît et aucun écran ne bouge.
 * Les numéros suivent les formats que payment-2 valide à l'étape
 * `SELECT_SOURCE_ACCOUNT` (compte wallet sur 10 à 14 chiffres, mobile `226` +
 * 8 chiffres), pour que le préremplissage passe ses contrôles de saisie. Le
 * formulaire du rail bancaire demande en plus le titulaire, d'où `holder`.
 */
exports.STATIC_CLIENT_ACCOUNTS = [
    {
        id: 'wallet',
        name: 'Portefeuille',
        kind: 'WALLET',
        rail: 'CORIS_MONEY',
        number: '0011000003090',
        msisdn: '22670123456',
        holder: 'Aminata Traoré',
        maskedNumber: '+226 70 12 34 56',
        description: 'Wallet électronique · +226 70 12 34 56',
        balance: 248500,
        currency: 'XOF',
        linked: false,
        debitable: true,
        monthlyCeiling: 2000000
    },
    {
        id: 'current',
        name: 'Compte courant',
        kind: 'BANK',
        rail: 'CORIS_BANK',
        number: '00047324101',
        holder: 'Aminata Traoré',
        maskedNumber: 'BF76 ••• 4021',
        description: 'BF76 ••• 4021 · Coris Bank',
        balance: 1284000,
        currency: 'XOF',
        linked: true,
        debitable: true
    },
    {
        id: 'pro',
        name: 'Compte pro',
        kind: 'MERCHANT',
        rail: 'CORIS_BANK',
        maskedNumber: '••• 8890',
        description: 'Boutique Wend-Kuuni · ••• 8890',
        balance: 596200,
        currency: 'XOF',
        linked: true,
        debitable: false,
        note: 'Compte marchand · encaissements QR'
    },
    {
        id: 'savings',
        name: 'Épargne Tontine',
        kind: 'SAVINGS',
        rail: 'CORIS_MONEY',
        description: 'Versement auto 25 000 F / mois',
        balance: 410000,
        currency: 'XOF',
        linked: true,
        debitable: false,
        note: 'Prochain versement le 30/09'
    }
];
