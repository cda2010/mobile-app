/** Cible de rejeu depuis le détail historique. */
export interface CorisTxReplay {
  route: string;
  queryParams?: Record<string, string>;
  /**
   * Réponses métier de la transaction d'origine — injectées dans la session
   * du produit pour préremplir toutes les étapes du nouveau parcours.
   */
  draft?: Record<string, unknown>;
}

/** Ported from app/src/data/transactions.ts — icons mapped to Ionicons. */
export interface CorisTx {
  id: string;
  icon: string;
  title: string;
  sub: string;
  amount: string;
  inflow: boolean;
  /** Libellé type d’opération (détail). */
  type: string;
  /** Code produit catalogue (ex. ACCOUNT_TRANSFER) — pour rejeu / filtres. */
  productCode?: string;
  /** Date / heure affichée dans le détail. */
  when: string;
  /** ISO pour regroupement (historique API). */
  whenIso?: string;
  /** Montant numérique pour totaux. */
  rawAmount?: number;
  /** Référence métier. */
  ref: string;
  /** Compte débité ou crédité. */
  account: string;
  /** Frais éventuels (texte déjà formaté). */
  fee?: string;
  status?: string;
  /** Statut brut gateway (ex. `WAITING_APPROVAL`) — `status` n'est que le libellé FR. */
  statusCode?: string;
  /** Point de retrait / dépôt (agent, agence) — détail. */
  agentDisplay?: string;
  /** Si défini, le détail propose « Rejouer la transaction ». */
  replay?: CorisTxReplay;
  /** Paiement encore ouvert : le détail propose « Continuer l’opération ». */
  resumable?: boolean;
}

export const RECENT_TX: CorisTx[] = [
  {
    id: 'tx-1',
    icon: 'arrow-up-outline',
    title: 'Transfert · vers Ibrahim Sawadogo (70 12 34 56) · Coris Money',
    sub: 'Validée · Frais de scolarité · 14:02',
    amount: '−25 000 F',
    inflow: false,
    type: 'Transfert',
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
    title: 'Dépôt d’espèces · via Agent Zone 4 · Coris Money',
    sub: 'Validée · Coris Money · 11:20',
    amount: '+150 000 F',
    inflow: true,
    type: 'Dépôt d’espèces',
    when: '6 sept. 2026 · 11:20',
    ref: 'DEP-260906-1120',
    account: 'Wallet Coris Money · +226 70 •• •• ••',
    fee: 'Gratuit',
    status: 'Validée'
  },
  {
    id: 'tx-3',
    icon: 'flash-outline',
    title: 'Paiement de facture · vers SONABEL · Réf. 12345678',
    sub: 'Validée · Facture juillet 2026 · 18:41',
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
    title: 'Paiement marchand · vers Alimentation Wend-Kuuni',
    sub: 'Validée · QR · 12:15',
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

export const HISTORY_GROUPS: { day: string; items: CorisTx[] }[] = [
  {
    day: "Aujourd'hui",
    items: [RECENT_TX[0], RECENT_TX[1]]
  },
  {
    day: 'Hier',
    items: [
      RECENT_TX[2],
      RECENT_TX[3],
      {
        id: 'tx-5',
        icon: 'phone-portrait-outline',
        title: 'Achat crédit téléphone · vers 70 12 34 56 · Orange Money',
        sub: 'Validée · Forfait internet 5 Go · 09:08',
        amount: '−5 000 F',
        inflow: false,
        type: 'Achat crédit téléphone',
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
export const CONTACTS = [
  { name: 'Ibrahim S', ini: 'IS', phone: '+226 70 12 34 56' },
  { name: 'Fatou K', ini: 'FK', phone: '+226 76 98 76 54' },
  { name: 'Moussa D', ini: 'MD', phone: '+226 71 11 22 33' },
  { name: 'Awa N', ini: 'AN', phone: '+226 75 44 55 66' }
];
