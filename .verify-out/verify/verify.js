"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/* Banc d'essai jetable — exécute le code réel dans Node pour vérifier la
   logique introduite (comptes client, registre de capabilities, mapper). */
const client_accounts_service_1 = require("../src/app/core/accounts/client-accounts.service");
const capability_registry_service_1 = require("../src/app/core/plugin/capability-registry.service");
const plugin_launcher_targets_1 = require("../src/app/core/plugin/plugin-launcher.targets");
const gateway_tx_mapper_1 = require("../src/app/core/coris-data/gateway-tx.mapper");
const transfer_plugin_1 = require("../src/app/plugins/transfer/transfer.plugin");
const bill_payment_plugin_1 = require("../src/app/plugins/bill-payment/bill-payment.plugin");
const account_link_plugin_1 = require("../src/app/plugins/account-link/account-link.plugin");
let passed = 0;
const failures = [];
function check(label, actual, expected) {
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    if (a === e) {
        passed++;
        console.log(`  ok   ${label}`);
    }
    else {
        failures.push(`${label}\n         attendu ${e}\n         obtenu  ${a}`);
        console.log(`  FAIL ${label} — attendu ${e}, obtenu ${a}`);
    }
}
console.log('\n== ClientAccountsService : accesseurs intentionnels ==');
const accounts = new client_accounts_service_1.ClientAccountsService();
check('nombre de comptes', accounts.count, 4);
check('primary = wallet', accounts.primary()?.name, 'Portefeuille');
check('debitable', accounts.debitable().map((a) => a.id), ['wallet', 'current']);
check('firstOfKind BANK', accounts.firstOfKind('BANK')?.name, 'Compte courant');
check('firstOfKind SAVINGS', accounts.firstOfKind('SAVINGS')?.id, 'savings');
check('byId savings', accounts.byId('savings')?.name, 'Épargne Tontine');
check('byId inconnu', accounts.byId('nope'), null);
check('atIndex 1', accounts.atIndex(1)?.id, 'current');
check('atIndex hors bornes retombe sur le 1er', accounts.atIndex(99)?.id, 'wallet');
check('total des soldes', accounts.total(), 248500 + 1284000 + 596200 + 410000);
console.log("\n== Parité d'affichage avec l'ancienne constante ACCOUNTS ==");
const view = (id) => accounts.byId(id);
check('wallet.icon', view('wallet').icon, 'wallet-outline');
check('wallet.tag', view('wallet').tag, 'Actif');
check('wallet.sub', view('wallet').sub, 'Wallet électronique · +226 70 12 34 56');
check('wallet.meta', view('wallet').meta, 'Plafond mensuel 2 000 000 F');
check('wallet.metaIcon', view('wallet').metaIcon, 'speedometer-outline');
check('wallet.amount alias solde', view('wallet').amount, 248500);
check('current.icon', view('current').icon, 'business-outline');
check('current.tag', view('current').tag, 'Lié');
check('current.sub', view('current').sub, 'BF76 ••• 4021 · Coris Bank');
check('current.meta', view('current').meta, 'Compte bancaire lié · BF76 ••• 4021');
check('current.metaIcon', view('current').metaIcon, 'link-outline');
check('pro.icon', view('pro').icon, 'storefront-outline');
check('pro.meta', view('pro').meta, 'Compte marchand · encaissements QR');
check('pro.metaIcon', view('pro').metaIcon, 'qr-code-outline');
check('savings.icon', view('savings').icon, 'leaf-outline');
check('savings.meta', view('savings').meta, 'Prochain versement le 30/09');
check('savings.metaIcon', view('savings').metaIcon, 'calendar-outline');
console.log('\n== Préremplissage SELECT_SOURCE_ACCOUNT ==');
const walletDefaults = accounts.gatewaySourceDefaults('CORIS_MONEY');
check('champs préremplis', Object.keys(walletDefaults).sort(), [
    'accountName',
    'msisdn',
    'sourceAccount'
]);
check('sourceAccount', walletDefaults['sourceAccount'], '0011000003090');
check('msisdn', walletDefaults['msisdn'], '22670123456');
// Contraintes réelles du formulaire account-transfer-source-coris-money.json
check('sourceAccount passe ^[0-9]{10,14}$', /^[0-9]{10,14}$/.test(walletDefaults['sourceAccount']), true);
check('msisdn passe ^226\\d{8}$', /^226\d{8}$/.test(walletDefaults['msisdn']), true);
// Le formulaire du rail bancaire demande le titulaire en plus du numéro.
check('rail bancaire → numéro et titulaire', accounts.gatewaySourceDefaults('CORIS_BANK'), {
    sourceAccount: '00047324101',
    accountName: 'Aminata Traoré'
});
check('rail inconnu retombe sur primary', accounts.gatewaySourceDefaults('WAVE')['sourceAccount'], '0011000003090');
console.log('\n== CapabilityRegistryService ==');
const registry = new capability_registry_service_1.CapabilityRegistryService();
const transfer = new transfer_plugin_1.TransferPlugin();
const bills = new bill_payment_plugin_1.BillPaymentPlugin();
registry.register(transfer.id, transfer.capabilities());
registry.register(bills.id, bills.capabilities());
check('route ACCOUNT_TRANSFER', registry.resolve('ACCOUNT_TRANSFER')?.route, '/tabs/transfer');
check('code insensible à la casse/espaces', registry.resolve(' account_transfer ')?.pluginId, 'transfer');
check('alias PAIEMENT_FACTURE', registry.resolve('PAIEMENT_FACTURE')?.pluginId, 'bill-payment');
check('alias INTERNATIONAL_TRANSFER', registry.resolve('INTERNATIONAL_TRANSFER')?.route, '/tabs/transfer');
check('icône déclarée BILL_PAYMENT', registry.resolve('BILL_PAYMENT')?.icon, 'flash-outline');
check('transfert sans icône déclarée', registry.resolve('ACCOUNT_TRANSFER')?.icon, undefined);
check('produit non servi', registry.resolve('SWIFT'), undefined);
check('code vide', registry.resolve(''), undefined);
check('code null', registry.resolve(null), undefined);
check('une entrée par produit malgré les alias', registry.all().length, 2);
check('filtres historique', registry.historyFilters().map((f) => `${f.label}:${f.productCode}`), ['Transferts:ACCOUNT_TRANSFER', 'Factures:BILL_PAYMENT']);
registry.register('squatteur', [{ id: 'ACCOUNT_TRANSFER', route: '/pirate' }]);
check('premier enregistré gagne', registry.resolve('ACCOUNT_TRANSFER')?.route, '/tabs/transfer');
registry.reset();
check('reset vide l’index', registry.resolve('ACCOUNT_TRANSFER'), undefined);
check('reset vide la liste', registry.all().length, 0);
console.log('\n== Actions de la liste des comptes ==');
const accountRegistry = new capability_registry_service_1.CapabilityRegistryService();
const link = new account_link_plugin_1.AccountLinkPlugin();
accountRegistry.register(transfer.id, transfer.capabilities());
check('aucune action déclarée → aucune ligne', accountRegistry.accountActions().length, 0);
accountRegistry.register(link.id, link.capabilities());
check('le plugin LINK fournit la ligne', accountRegistry.accountActions().map((a) => `${a.label}:${a.route}`), ['Rattacher un compte:/link-account']);
check('produit porté par l’action', accountRegistry.accountActions()[0].productCode, 'LINK');
check('icône par défaut si non déclarée', accountRegistry.accountActions()[0].icon, 'add-outline');
check('alias REGISTER résolu vers le plugin', accountRegistry.resolve('REGISTER')?.pluginId, 'account-link');
// Une action sans route n'a nulle part où envoyer le client.
accountRegistry.register('bancal', [
    { id: 'CLOSE_ACCOUNT', accountAction: { label: 'Clôturer', order: 1 } }
]);
check('action sans route ignorée', accountRegistry.accountActions().length, 1);
accountRegistry.register('propre', [
    { id: 'CLOSE_ACCOUNT_2', route: '/close', accountAction: { label: 'Clôturer', order: 1 } }
]);
check('actions triées par ordre demandé', accountRegistry.accountActions().map((a) => a.label), ['Clôturer', 'Rattacher un compte']);
console.log('\n== PluginLauncher : résolution de cible ==');
const launchRegistry = new capability_registry_service_1.CapabilityRegistryService();
launchRegistry.register(transfer.id, transfer.capabilities());
launchRegistry.register(link.id, link.capabilities());
check('produit LINK → route du plugin', (0, plugin_launcher_targets_1.targetFromCapability)(launchRegistry.resolve('LINK')), { route: '/link-account', pluginId: 'account-link' });
check('alias REGISTER → même cible', (0, plugin_launcher_targets_1.targetFromCapability)(launchRegistry.resolve('REGISTER'))?.route, '/link-account');
check('produit ACCOUNT_TRANSFER → onglet transfert', (0, plugin_launcher_targets_1.targetFromCapability)(launchRegistry.resolve('ACCOUNT_TRANSFER')), { route: '/tabs/transfer', pluginId: 'transfer' });
check('produit inconnu → pas de cible', (0, plugin_launcher_targets_1.targetFromCapability)(launchRegistry.resolve('SWIFT')), null);
check('capability sans route → pas de cible', (0, plugin_launcher_targets_1.targetFromCapability)({ pluginId: 'x', route: '  ' }), null);
console.log('\n== Compte rattaché ajouté à la liste ==');
const linked = {
    id: 'linked-wave-22670000000',
    name: 'Wave',
    kind: 'WALLET',
    rail: 'WAVE',
    msisdn: '22670000000',
    maskedNumber: '••• 0000',
    balance: 0,
    currency: 'XOF',
    linked: true,
    debitable: true
};
const activeBefore = accounts.active()?.id;
accounts.append(linked);
check('le compte apparaît', accounts.count, 5);
check('marqué comme lié', accounts.byId(linked.id)?.tag, 'Lié');
check('débitable sur son rail', accounts.debitableOnRail('WAVE').map((a) => a.id), [linked.id]);
check('le compte actif ne bouge pas', accounts.active()?.id, activeBefore);
accounts.append(linked);
check('ajout idempotent', accounts.count, 5);
console.log('\n== mapGatewayTx : routage par capability ==');
registry.register(transfer.id, transfer.capabilities());
registry.register(bills.id, bills.capabilities());
const hints = (product) => registry.resolve(product);
const tx = (over) => ({
    paymentId: 'PAY-1',
    amount: 5000,
    currency: 'XOF',
    status: 'SUCCESS',
    createdAt: '2026-09-16T10:00:00Z',
    ...over
});
const bill = (0, gateway_tx_mapper_1.mapGatewayTx)(tx({ catalogServiceCode: 'BILL_PAYMENT' }), hints);
check('facture → route', bill.replay?.route, '/tabs/bills');
check('facture → icône déclarée', bill.icon, 'flash-outline');
check('facture → sortie', bill.inflow, false);
const legacyBill = (0, gateway_tx_mapper_1.mapGatewayTx)(tx({ catalogServiceCode: 'PAIEMENT_FACTURE' }), hints);
check('code facture historique → route', legacyBill.replay?.route, '/tabs/bills');
const trf = (0, gateway_tx_mapper_1.mapGatewayTx)(tx({ catalogServiceCode: 'ACCOUNT_TRANSFER' }), hints);
check('transfert → route', trf.replay?.route, '/tabs/transfer');
check('transfert → icône de repli', trf.icon, 'arrow-up-outline');
const cashIn = (0, gateway_tx_mapper_1.mapGatewayTx)(tx({ catalogServiceCode: 'CASH_IN' }), hints);
check('dépôt → entrée d’argent', cashIn.inflow, true);
check('dépôt → icône de famille', cashIn.icon, 'cash-outline');
check('dépôt → aucun plugin, aucun rejeu', cashIn.replay, undefined);
const unknown = (0, gateway_tx_mapper_1.mapGatewayTx)(tx({ catalogServiceCode: 'SWIFT' }), hints);
check('produit non servi → aucun rejeu', unknown.replay, undefined);
check('produit non servi → icône de repli', unknown.icon, 'arrow-up-outline');
console.log(`\n${failures.length ? 'ÉCHECS' : 'TOUT VERT'} — ${passed} assertions passées, ${failures.length} échouées`);
for (const f of failures) {
    console.log(`  - ${f}`);
}
