"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillPaymentPlugin = void 0;
const catalog_plugin_1 = require("../_shared/catalog-plugin");
const i18n_1 = require("./i18n");
/** Paiement facture — onglet `/tabs/bills`. */
class BillPaymentPlugin extends catalog_plugin_1.CatalogPlugin {
    constructor() {
        super(...arguments);
        this.id = 'bill-payment';
        this.name = 'Paiement facture';
    }
    routes() {
        return [
            {
                path: 'bills',
                parent: 'tabs',
                loadComponent: () => Promise.resolve().then(() => __importStar(require('./pages/bill-payment-home/bill-payment-home.page'))).then((m) => m.BillPaymentHomePage)
            }
        ];
    }
    menu() {
        return [
            {
                label: 'Factures',
                icon: 'receipt-outline',
                route: '/tabs/bills',
                permission: 'PAYMENT.BILL.CREATE'
            }
        ];
    }
    services() {
        return [
            {
                id: 'bill-payment',
                label: 'Facturier',
                icon: 'receipt-outline',
                pluginId: this.id,
                route: '/tabs/bills',
                order: 2,
                enabled: true,
                showOnHome: true,
                permission: 'PAYMENT.BILL.CREATE'
            },
            {
                id: 'bill-payment-svc',
                label: 'Facturier',
                icon: 'receipt-outline',
                pluginId: this.id,
                route: '/tabs/bills',
                order: 5,
                enabled: true,
                showOnHome: false,
                group: 'Paiements',
                sub: 'Électricité, eau, TV, scolarité',
                permission: 'PAYMENT.BILL.CREATE'
            }
        ];
    }
    quickActions() {
        return [
            {
                id: 'bills',
                label: 'Facturier',
                icon: 'receipt-outline',
                route: '/tabs/bills',
                tone: 'soft',
                order: 50,
                permission: 'PAYMENT.BILL.CREATE'
            }
        ];
    }
    messages() {
        return i18n_1.MESSAGES;
    }
    capabilities() {
        return [
            {
                id: 'BILL_PAYMENT',
                /** Code historique du même produit côté payment-2. */
                aliases: ['PAIEMENT_FACTURE'],
                label: 'Paiement de facture',
                route: '/tabs/bills',
                icon: 'flash-outline',
                historyFilter: { label: 'Factures' }
            }
        ];
    }
    permissions() {
        return ['PAYMENT.BILL.CREATE'];
    }
}
exports.BillPaymentPlugin = BillPaymentPlugin;
