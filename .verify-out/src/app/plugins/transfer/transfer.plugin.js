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
exports.TransferPlugin = void 0;
const catalog_plugin_1 = require("../_shared/catalog-plugin");
const flows_data_1 = require("./flows.data");
const i18n_1 = require("./i18n");
const product_1 = require("./product");
/** Transfert — onglet `/tabs/transfer` + flows shell. */
class TransferPlugin extends catalog_plugin_1.CatalogPlugin {
    constructor() {
        super(...arguments);
        this.id = 'transfer';
        this.name = 'Transfert';
    }
    routes() {
        return [
            {
                path: 'transfer',
                parent: 'tabs',
                loadComponent: () => Promise.resolve().then(() => __importStar(require('./pages/transfer-home/transfer-home.page'))).then((m) => m.TransferHomePage)
            }
        ];
    }
    menu() {
        return [
            {
                label: 'Transfert',
                icon: 'swap-horizontal-outline',
                route: '/tabs/transfer',
                permission: 'PAYMENT.TRANSFER.CREATE'
            }
        ];
    }
    services() {
        return [
            {
                id: 'transfer',
                label: 'Transfert',
                icon: 'paper-plane-outline',
                pluginId: this.id,
                route: '/tabs/transfer',
                order: 1,
                enabled: true,
                showOnHome: true,
                permission: 'PAYMENT.TRANSFER.CREATE'
            },
            {
                id: 'send',
                label: 'Envoyer de l’argent',
                icon: 'paper-plane-outline',
                pluginId: this.id,
                route: '/tabs/transfer',
                order: 1,
                enabled: true,
                showOnHome: false,
                group: 'Transferts',
                sub: 'Wallet, banque, autre réseau',
                permission: 'PAYMENT.TRANSFER.CREATE'
            },
            {
                id: 'request',
                label: 'Demander de l’argent',
                icon: 'arrow-down-outline',
                pluginId: this.id,
                route: '/flow',
                queryParams: { id: 'request' },
                order: 2,
                enabled: true,
                showOnHome: false,
                group: 'Transferts',
                sub: 'Lien, QR ou SMS',
                permission: 'PAYMENT.TRANSFER.CREATE'
            }
        ];
    }
    quickActions() {
        return [
            {
                id: 'send',
                label: 'Envoyer',
                icon: 'arrow-up-outline',
                route: '/tabs/transfer',
                tone: 'primary',
                locked: true,
                order: 10,
                permission: 'PAYMENT.TRANSFER.CREATE'
            }
        ];
    }
    flows() {
        return flows_data_1.TRANSFER_FLOWS;
    }
    messages() {
        return i18n_1.MESSAGES;
    }
    capabilities() {
        return [
            {
                id: product_1.TRANSFER_PRODUCT_CODE,
                // Le shell n'a pas d'écran propre au transfert international : sa reprise
                // passe par ce parcours, comme avant l'index des capabilities.
                aliases: ['INTERNATIONAL_TRANSFER'],
                label: product_1.TRANSFER_FALLBACK_NAME,
                route: '/tabs/transfer',
                historyFilter: { label: 'Transferts' }
            }
        ];
    }
    permissions() {
        return ['PAYMENT.TRANSFER.CREATE'];
    }
}
exports.TransferPlugin = TransferPlugin;
