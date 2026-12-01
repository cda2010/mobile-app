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
exports.AccountLinkPlugin = void 0;
const catalog_plugin_1 = require("../_shared/catalog-plugin");
const i18n_1 = require("./i18n");
const product_1 = require("./product");
/**
 * Rattachement de compte — produit `LINK` de payment-2.
 *
 * Le plugin n'apporte qu'un code produit et une route : le parcours entier
 * (choix du wallet, saisie du numéro, validation, récapitulatif, code, liaison)
 * est décrit par le catalogue et joué par `p2-journey-renderer`.
 *
 * L'action déclarée ici est ce qui fait apparaître « Rattacher un compte » dans
 * la liste des comptes du shell : sans ce plugin, la ligne n'existe pas.
 */
class AccountLinkPlugin extends catalog_plugin_1.CatalogPlugin {
    constructor() {
        super(...arguments);
        this.id = 'account-link';
        this.name = 'Liaison de compte';
    }
    routes() {
        return [
            {
                path: 'link-account',
                loadComponent: () => Promise.resolve().then(() => __importStar(require('./pages/link-account/link-account.page'))).then((m) => m.LinkAccountPage)
            }
        ];
    }
    services() {
        return [
            {
                id: 'link-account',
                label: 'Rattacher un compte',
                icon: 'link-outline',
                pluginId: this.id,
                route: '/link-account',
                order: 5,
                enabled: true,
                showOnHome: false,
                group: 'Compte',
                sub: 'Wallet d’un autre réseau'
            }
        ];
    }
    messages() {
        return i18n_1.MESSAGES;
    }
    capabilities() {
        return [
            {
                id: product_1.LINK_PRODUCT_CODE,
                aliases: ['REGISTER', 'ACCOUNT_LINK'],
                label: product_1.LINK_FALLBACK_NAME,
                route: '/link-account',
                icon: 'link-outline',
                accountAction: { label: 'Rattacher un compte', icon: 'add-outline', order: 10 }
            }
        ];
    }
}
exports.AccountLinkPlugin = AccountLinkPlugin;
