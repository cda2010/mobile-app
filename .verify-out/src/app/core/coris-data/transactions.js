"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONTACTS = exports.HISTORY_GROUPS = exports.RECENT_TX = void 0;
exports.RECENT_TX = [
    {
        id: 'tx-1',
        icon: 'arrow-up-outline',
        title: 'Ibrahim Sawadogo',
        sub: 'Transfert wallet · 14:02',
        amount: '−25 000 F',
        inflow: false,
        type: 'Transfert wallet',
        when: '6 sept. 2026 · 14:02',
        ref: 'TRF-260906-1402',
        account: 'Wallet Coris Money · +226 70 •• •• ••',
        fee: '250 F',
        status: 'Validée',
        replay: {
            route: '/flow',
            queryParams: { id: 'send', amount: '25000', contact: '0' }
        }
    },
    {
        id: 'tx-2',
        icon: 'arrow-down-outline',
        title: 'Dépôt agent Zone 4',
        sub: "Aujourd'hui · 11:20",
        amount: '+150 000 F',
        inflow: true,
        type: 'Dépôt agent',
        when: '6 sept. 2026 · 11:20',
        ref: 'DEP-260906-1120',
        account: 'Wallet Coris Money · +226 70 •• •• ••',
        fee: 'Gratuit',
        status: 'Validée'
    },
    {
        id: 'tx-3',
        icon: 'flash-outline',
        title: 'SONABEL',
        sub: 'Facture juillet · hier',
        amount: '−18 750 F',
        inflow: false,
        type: 'Paiement de facture',
        when: '5 sept. 2026 · 18:41',
        ref: 'BILL-SON-0726',
        account: 'Wallet Coris Money · +226 70 •• •• ••',
        fee: 'Aucun',
        status: 'Validée',
        replay: {
            route: '/tabs/bills',
            queryParams: { amount: '18750', biller: 'SONABEL' }
        }
    },
    {
        id: 'tx-4',
        icon: 'storefront-outline',
        title: 'Alimentation Wend-Kuuni',
        sub: 'Paiement marchand · hier',
        amount: '−7 400 F',
        inflow: false,
        type: 'Paiement marchand',
        when: '5 sept. 2026 · 12:15',
        ref: 'QR-4471-0915',
        account: 'Wallet Coris Money · +226 70 •• •• ••',
        fee: 'Aucun',
        status: 'Validée',
        replay: {
            route: '/qr',
            queryParams: { mode: 'scan', amount: '7400' }
        }
    }
];
exports.HISTORY_GROUPS = [
    {
        day: "Aujourd'hui",
        items: [exports.RECENT_TX[0], exports.RECENT_TX[1]]
    },
    {
        day: 'Hier',
        items: [
            exports.RECENT_TX[2],
            exports.RECENT_TX[3],
            {
                id: 'tx-5',
                icon: 'phone-portrait-outline',
                title: 'Recharge crédit',
                sub: 'Forfait internet 5 Go',
                amount: '−5 000 F',
                inflow: false,
                type: 'Crédit & forfaits',
                when: '5 sept. 2026 · 09:08',
                ref: 'AIR-5GO-0908',
                account: 'Wallet Coris Money · +226 70 •• •• ••',
                fee: 'Aucun',
                status: 'Validée',
                replay: {
                    route: '/flow',
                    queryParams: { id: 'airtime', amount: '5000' }
                }
            }
        ]
    }
];
/** Ported from app/src/data/flows.ts CONTACTS */
exports.CONTACTS = [
    { name: 'Ibrahim S', ini: 'IS', phone: '+226 70 12 34 56' },
    { name: 'Fatou K', ini: 'FK', phone: '+226 76 98 76 54' },
    { name: 'Moussa D', ini: 'MD', phone: '+226 71 11 22 33' },
    { name: 'Awa N', ini: 'AN', phone: '+226 75 44 55 66' }
];
