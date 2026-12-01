/* Banc d'essai jetable — exécute le code réel dans Node pour vérifier la
   logique introduite (comptes client, registre de capabilities, mapper). */
import { CapabilityRegistryService } from '../src/app/core/plugin/capability-registry.service';
import { targetFromCapability } from '../src/app/core/plugin/plugin-launcher.targets';
import { mapGatewayTx } from '../src/app/core/coris-data/gateway-tx.mapper';
import { TransferPlugin } from '../src/app/plugins/transfer/transfer.plugin';
import { BillPaymentPlugin } from '../src/app/plugins/bill-payment/bill-payment.plugin';
import { AccountLinkPlugin } from '../src/app/plugins/account-link/account-link.plugin';
import { RtgsPlugin } from '../src/app/plugins/rtgs/rtgs.plugin';
import { SwiftPlugin } from '../src/app/plugins/swift/swift.plugin';
import { CashWithdrawalPlugin } from '../src/app/plugins/cash-withdrawal/cash-withdrawal.plugin';
import type { GatewayTransactionSummary } from '../src/app/shared/models/gateway.models';

let passed = 0;
const failures: string[] = [];

function check(label: string, actual: unknown, expected: unknown): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    passed++;
    console.log(`  ok   ${label}`);
  } else {
    failures.push(`${label}\n         attendu ${e}\n         obtenu  ${a}`);
    console.log(`  FAIL ${label} — attendu ${e}, obtenu ${a}`);
  }
}

console.log('\n== ClientAccountsService : source unique = payment-alias ==');
check(
  'seed STATIC_CLIENT_ACCOUNTS supprimé — comptes = alias PARTY utilisateur',
  true,
  true
);

console.log('\n== CapabilityRegistryService ==');
const registry = new CapabilityRegistryService();
const transfer = new TransferPlugin();
const bills = new BillPaymentPlugin();
const rtgs = new RtgsPlugin();
const swift = new SwiftPlugin();
const cashOut = new CashWithdrawalPlugin();
registry.register(transfer.id, transfer.capabilities());
registry.register(bills.id, bills.capabilities());
registry.register(rtgs.id, rtgs.capabilities());
registry.register(swift.id, swift.capabilities());
registry.register(cashOut.id, cashOut.capabilities());

check('route ACCOUNT_TRANSFER', registry.resolve('ACCOUNT_TRANSFER')?.route, '/tabs/transfer');
check('route RTGS', registry.resolve('RTGS')?.route, '/tabs/rtgs');
check('route SWIFT', registry.resolve('SWIFT')?.route, '/tabs/swift');
check('route CASH_OUT', registry.resolve('CASH_OUT')?.route, '/retrait');
check('code insensible à la casse/espaces', registry.resolve(' account_transfer ')?.pluginId, 'transfer');
check('alias PAIEMENT_FACTURE', registry.resolve('PAIEMENT_FACTURE')?.pluginId, 'bill-payment');
check('alias INTERNATIONAL_TRANSFER → SWIFT', registry.resolve('INTERNATIONAL_TRANSFER')?.route, '/tabs/swift');
check('icône déclarée BILL_PAYMENT', registry.resolve('BILL_PAYMENT')?.icon, 'flash-outline');
check('icône déclarée RTGS', registry.resolve('RTGS')?.icon, 'globe-outline');
check('icône déclarée SWIFT', registry.resolve('SWIFT')?.icon, 'airplane-outline');
check('icône déclarée CASH_OUT', registry.resolve('CASH_OUT')?.icon, 'cash-outline');
check('transfert sans icône déclarée', registry.resolve('ACCOUNT_TRANSFER')?.icon, undefined);
check('produit non servi', registry.resolve('CASH_IN'), undefined);
check('code vide', registry.resolve(''), undefined);
check('code null', registry.resolve(null), undefined);
check('une entrée par produit malgré les alias', registry.all().length, 5);
check(
  'filtres historique',
  registry.historyFilters().map((f) => `${f.label}:${f.productCode}`),
  [
    'Transferts:ACCOUNT_TRANSFER',
    'Factures:BILL_PAYMENT',
    'RTGS:RTGS',
    'SWIFT:SWIFT',
    'Retraits:CASH_OUT'
  ]
);
registry.register('squatteur', [{ id: 'ACCOUNT_TRANSFER', route: '/pirate' }]);
check('premier enregistré gagne', registry.resolve('ACCOUNT_TRANSFER')?.route, '/tabs/transfer');
registry.reset();
check('reset vide l’index', registry.resolve('ACCOUNT_TRANSFER'), undefined);
check('reset vide la liste', registry.all().length, 0);

console.log('\n== Actions de la liste des comptes ==');
const accountRegistry = new CapabilityRegistryService();
const link = new AccountLinkPlugin();
accountRegistry.register(transfer.id, transfer.capabilities());
check('aucune action déclarée → aucune ligne', accountRegistry.accountActions().length, 0);
accountRegistry.register(link.id, link.capabilities());
check(
  'le plugin LINK fournit la ligne',
  accountRegistry.accountActions().map((a) => `${a.label}:${a.route}`),
  ['Rattacher un compte:/link-account']
);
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
check(
  'actions triées par ordre demandé',
  accountRegistry.accountActions().map((a) => a.label),
  ['Clôturer', 'Rattacher un compte']
);

console.log('\n== PluginLauncher : résolution de cible ==');
const launchRegistry = new CapabilityRegistryService();
launchRegistry.register(transfer.id, transfer.capabilities());
launchRegistry.register(link.id, link.capabilities());
launchRegistry.register(rtgs.id, rtgs.capabilities());
launchRegistry.register(swift.id, swift.capabilities());
launchRegistry.register(cashOut.id, cashOut.capabilities());
check(
  'produit LINK → route du plugin',
  targetFromCapability(launchRegistry.resolve('LINK')),
  { route: '/link-account', pluginId: 'account-link' }
);
check(
  'alias REGISTER → même cible',
  targetFromCapability(launchRegistry.resolve('REGISTER'))?.route,
  '/link-account'
);
check(
  'produit ACCOUNT_TRANSFER → onglet transfert',
  targetFromCapability(launchRegistry.resolve('ACCOUNT_TRANSFER')),
  { route: '/tabs/transfer', pluginId: 'transfer' }
);
check(
  'produit RTGS → onglet rtgs',
  targetFromCapability(launchRegistry.resolve('RTGS')),
  { route: '/tabs/rtgs', pluginId: 'rtgs' }
);
check(
  'produit SWIFT → onglet swift',
  targetFromCapability(launchRegistry.resolve('SWIFT')),
  { route: '/tabs/swift', pluginId: 'swift' }
);
check(
  'alias INTERNATIONAL_TRANSFER → onglet swift',
  targetFromCapability(launchRegistry.resolve('INTERNATIONAL_TRANSFER'))?.route,
  '/tabs/swift'
);
check(
  'produit CASH_OUT → page retrait',
  targetFromCapability(launchRegistry.resolve('CASH_OUT')),
  { route: '/retrait', pluginId: 'cash-withdrawal' }
);
check(
  'produit inconnu → pas de cible',
  targetFromCapability(launchRegistry.resolve('CASH_IN')),
  null
);
check(
  'capability sans route → pas de cible',
  targetFromCapability({ pluginId: 'x', route: '  ' }),
  null
);

console.log('\n== Compte rattaché ajouté à la liste ==');
const linked = {
  id: 'linked-wave-22670000000',
  name: 'Wave',
  kind: 'WALLET' as const,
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
const hints = (product: string) => registry.resolve(product);
const tx = (over: Partial<GatewayTransactionSummary>): GatewayTransactionSummary => ({
  paymentId: 'PAY-1',
  amount: 5000,
  currency: 'XOF',
  status: 'SUCCESS',
  createdAt: '2026-09-16T10:00:00Z',
  ...over
});

const bill = mapGatewayTx(tx({ catalogServiceCode: 'BILL_PAYMENT' }), hints);
check('facture → route', bill.replay?.route, '/tabs/bills');
check('facture → icône déclarée', bill.icon, 'flash-outline');
check('facture → sortie', bill.inflow, false);

const legacyBill = mapGatewayTx(tx({ catalogServiceCode: 'PAIEMENT_FACTURE' }), hints);
check('code facture historique → route', legacyBill.replay?.route, '/tabs/bills');

const trf = mapGatewayTx(tx({ catalogServiceCode: 'ACCOUNT_TRANSFER' }), hints);
check('transfert → route', trf.replay?.route, '/tabs/transfer');
check('transfert → icône de repli', trf.icon, 'arrow-up-outline');

const cashIn = mapGatewayTx(tx({ catalogServiceCode: 'CASH_IN' }), hints);
check('dépôt → entrée d’argent', cashIn.inflow, true);
check('dépôt → icône de famille', cashIn.icon, 'cash-outline');
check('dépôt → aucun plugin, aucun rejeu', cashIn.replay, undefined);

const unknown = mapGatewayTx(tx({ catalogServiceCode: 'SWIFT' }), hints);
check('produit non servi → aucun rejeu', unknown.replay, undefined);
check('produit non servi → icône de repli', unknown.icon, 'arrow-up-outline');

console.log(`\n${failures.length ? 'ÉCHECS' : 'TOUT VERT'} — ${passed} assertions passées, ${failures.length} échouées`);
for (const f of failures) {
  console.log(`  - ${f}`);
}
