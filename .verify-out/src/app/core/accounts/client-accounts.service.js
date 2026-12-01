"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClientAccountsService = void 0;
const core_1 = require("@angular/core");
const client_account_model_1 = require("./client-account.model");
const client_accounts_data_1 = require("./client-accounts.data");
/**
 * Comptes du client.
 *
 * Les données sont statiques aujourd'hui, mais le contrat est déjà celui d'une
 * source distante : des signaux et un `load()`. Le jour où une base les sert,
 * seul le corps de `load()` change — aucun écran n'a à bouger.
 *
 * Les accès sont intentionnels (`primary`, `debitable`, `firstOfKind`) et non
 * positionnels : un `accounts()[1]` voudrait dire « le compte courant » par
 * hasard, et deviendrait faux dès que l'ordre viendrait du serveur.
 */
let ClientAccountsService = class ClientAccountsService {
    constructor() {
        /**
         * Amorcé avec les comptes statiques pour que les écrans affichent quelque
         * chose sans attendre. Avec une source distante, l'amorce devient vide et
         * `loading()` porte l'attente.
         */
        this.source = (0, core_1.signal)(client_accounts_data_1.STATIC_CLIENT_ACCOUNTS);
        this.loaded = false;
        /**
         * Compte choisi par le client, où qu'il l'ait choisi : le bandeau de
         * l'accueil, un carrousel ou l'étape du compte émetteur. Un seul choix pour
         * toute l'app, sinon chaque écran repart sur le premier compte et le client
         * doit redire ce qu'il vient de dire.
         */
        this.selectedId = (0, core_1.signal)(null);
        this.loading = (0, core_1.signal)(false);
        this.accounts = (0, core_1.computed)(() => this.source().map(client_account_model_1.toAccountView));
        /** Comptes pouvant être débités, dans l'ordre d'affichage. */
        this.debitable = (0, core_1.computed)(() => this.accounts().filter((a) => a.debitable));
        /** Compte mis en avant — le premier débitable, le wallet en pratique. */
        this.primary = (0, core_1.computed)(() => this.debitable()[0] ?? this.accounts()[0] ?? null);
        /** Compte actif : celui que le client a choisi, à défaut le compte mis en avant. */
        this.active = (0, core_1.computed)(() => {
            const id = this.selectedId();
            return (id ? this.accounts().find((a) => a.id === id) : null) ?? this.primary();
        });
        /** Position du compte actif — pour les carrousels, qui raisonnent en index. */
        this.activeIndex = (0, core_1.computed)(() => {
            const id = this.active()?.id;
            const index = this.accounts().findIndex((a) => a.id === id);
            return index < 0 ? 0 : index;
        });
        this.total = (0, core_1.computed)(() => this.accounts().reduce((sum, a) => sum + a.balance, 0));
    }
    /** Idempotent : appelable à chaque entrée d'écran sans coût. */
    async load() {
        if (this.loaded) {
            return;
        }
        this.loading.set(true);
        try {
            this.source.set(client_accounts_data_1.STATIC_CLIENT_ACCOUNTS);
            this.loaded = true;
        }
        finally {
            this.loading.set(false);
        }
    }
    /**
     * Ajoute un compte que le client vient de rattacher.
     *
     * La source est statique : sans cet ajout, un compte lié par le produit
     * `LINK` n'apparaîtrait jamais dans la liste. Quand `load()` interrogera une
     * API, le rechargement fera autorité et cette méthode ne servira plus qu'à
     * l'affichage immédiat, avant le prochain chargement.
     *
     * Le compte actif ne change pas : son solde n'est pas encore connu, et
     * basculer le bandeau de l'accueil sur un compte à zéro serait trompeur.
     */
    append(account) {
        this.source.update((all) => all.some((a) => a.id === account.id) ? all : [...all, account]);
    }
    /** Ignore un identifiant inconnu : le compte actif reste celui qui l'était. */
    select(id) {
        if (this.accounts().some((a) => a.id === id)) {
            this.selectedId.set(id);
        }
    }
    selectByIndex(index) {
        const account = this.accounts()[index];
        if (account) {
            this.selectedId.set(account.id);
        }
    }
    byId(id) {
        return this.accounts().find((a) => a.id === id) ?? null;
    }
    firstOfKind(kind) {
        return this.accounts().find((a) => a.kind === kind) ?? null;
    }
    /** Pour les carrousels de comptes : l'index y désigne une position, pas un compte. */
    atIndex(index) {
        const all = this.accounts();
        return all[index] ?? all[0] ?? null;
    }
    get count() {
        return this.accounts().length;
    }
    /**
     * Comptes débitables d'un rail donné — les seuls candidats au compte émetteur
     * en cours de parcours : payment-2 sert un formulaire par rail
     * (`account-transfer-source-coris-money`, `…-coris-bank`), donc changer de
     * rail après la création du paiement reviendrait à changer d'écran.
     */
    debitableOnRail(rail) {
        const wanted = (rail || '').trim().toUpperCase();
        if (!wanted) {
            return this.debitable();
        }
        return this.debitable().filter((a) => a.rail.trim().toUpperCase() === wanted);
    }
    /**
     * Valeurs candidates pour les champs que payment-2 demande à l'étape
     * `SELECT_SOURCE_ACCOUNT` : le produit dit quels champs il veut et avec quel
     * format, le client fournit les valeurs. Elles alimentent `session.answers()`,
     * que le formulaire dynamique lit pour préremplir — l'utilisateur reste libre
     * de les corriger.
     *
     * Le compte actif est privilégié dès qu'il est éligible au rail demandé, pour
     * que le choix fait à l'accueil se retrouve ici.
     */
    gatewaySourceDefaults(rail) {
        const candidates = this.debitableOnRail(rail);
        const active = this.active();
        const account = (active && candidates.some((a) => a.id === active.id) ? active : candidates[0]) ??
            this.primary();
        if (!account) {
            return {};
        }
        const defaults = {};
        if (account.number)
            defaults['sourceAccount'] = account.number;
        if (account.msisdn)
            defaults['msisdn'] = account.msisdn;
        // Demandé par les formulaires du rail bancaire.
        if (account.holder)
            defaults['accountName'] = account.holder;
        return defaults;
    }
};
exports.ClientAccountsService = ClientAccountsService;
exports.ClientAccountsService = ClientAccountsService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], ClientAccountsService);
