/** Ported from app/src/data/billers.ts — icons mapped to Ionicons. */
export interface CorisBiller {
  icon: string;
  name: string;
  sub: string;
  code: string;
  amount?: number;
  reference?: string;
}

export interface CorisBillerGroup {
  title: string;
  /** Code aligné payment-2 (`ENERGY_WATER`, …). */
  categoryCode?: string;
  items: CorisBiller[];
}

/** Ordre + libellés des catégories (fallback si l’API n’envoie pas `categoryLabel`). */
export const BILLER_CATEGORY_META: Record<
  string,
  { label: string; order: number }
> = {
  ENERGY_WATER: { label: 'Énergie & eau', order: 1 },
  TELECOM_MEDIA: { label: 'Télécoms & TV', order: 2 },
  EDUCATION: { label: 'Éducation', order: 3 },
  GOVERNMENT: { label: 'État & taxes', order: 4 },
  INSURANCE_HEALTH: { label: 'Assurance & santé', order: 5 },
  OTHER: { label: 'Autres', order: 99 }
};

export const BILLERS: CorisBillerGroup[] = [
  {
    title: 'Énergie & eau',
    categoryCode: 'ENERGY_WATER',
    items: [
      { icon: 'flash-outline', name: 'SONABEL', sub: 'Électricité postpayée', code: 'SONABEL', amount: 18750, reference: '04 21 8834 7' },
      { icon: 'flash', name: 'SONABEL prépayé', sub: 'Recharge compteur', code: 'SONABEL_PRE', amount: 5000, reference: '04 21 8834 7' },
      { icon: 'water-outline', name: 'ONEA', sub: 'Eau courante', code: 'ONEA', amount: 9500, reference: '77 90 2214' },
      { icon: 'flame-outline', name: 'Gaz domestique', sub: 'Bouteilles et recharges', code: 'GAZ', amount: 6500, reference: 'GZ-2201' }
    ]
  },
  {
    title: 'Télécoms & TV',
    categoryCode: 'TELECOM_MEDIA',
    items: [
      { icon: 'phone-portrait-outline', name: 'Crédit & forfaits', sub: 'Tous opérateurs', code: 'AIRTIME', amount: 2000, reference: '+226 70 12 34 56' },
      { icon: 'wifi-outline', name: 'Fibre & internet', sub: 'Abonnement mensuel', code: 'FIBRE', amount: 25000, reference: 'Ligne 226 88' },
      { icon: 'tv-outline', name: 'Bouquets TV', sub: 'Réabonnement décodeur', code: 'TV', amount: 10000, reference: 'Décodeur 4412' }
    ]
  },
  {
    title: 'Éducation',
    categoryCode: 'EDUCATION',
    items: [
      { icon: 'school-outline', name: 'Frais de scolarité', sub: 'Écoles et universités', code: 'SCHOOL', amount: 15000, reference: 'SCO-2026-01' },
      { icon: 'book-outline', name: 'Concours & examens', sub: "Frais d'inscription", code: 'EXAM', amount: 5000, reference: 'EX-8801' }
    ]
  },
  {
    title: 'État & taxes',
    categoryCode: 'GOVERNMENT',
    items: [
      { icon: 'business-outline', name: 'Impôts & taxes', sub: 'DGI', code: 'TAX', amount: 45000, reference: 'DGI-4421' },
      { icon: 'document-text-outline', name: 'Vignette & documents', sub: 'Timbres fiscaux', code: 'VIGNETTE', amount: 3500, reference: 'VG-109' },
      { icon: 'shield-outline', name: 'Amendes', sub: 'Police et transports', code: 'FINE', amount: 10000, reference: 'AM-554' }
    ]
  },
  {
    title: 'Assurance & santé',
    categoryCode: 'INSURANCE_HEALTH',
    items: [
      { icon: 'medkit-outline', name: 'Assurance santé', sub: 'Cotisations mensuelles', code: 'HEALTH', amount: 12000, reference: 'AS-778' },
      { icon: 'car-outline', name: 'Assurance auto', sub: 'Prime et renouvellement', code: 'AUTO', amount: 28000, reference: 'AA-331' }
    ]
  }
];

export const BILLS_DUE = [
  { icon: 'flash-outline', name: 'SONABEL · août', due: 'Échéance le 12 septembre', amount: '18 750 F', amountValue: 18750, billerCode: 'SONABEL' },
  { icon: 'water-outline', name: 'ONEA · août', due: 'Échéance le 18 septembre', amount: '9 500 F', amountValue: 9500, billerCode: 'ONEA' },
  { icon: 'school-outline', name: 'Scolarité · trimestre 1', due: 'Échéance le 30 septembre', amount: '15 000 F', amountValue: 15000, billerCode: 'SCHOOL' }
];

export const BILL_FAVORITES = [
  { icon: 'flash-outline', name: 'SONABEL', sub: '04 21 8834 7', code: 'SONABEL' },
  { icon: 'water-outline', name: 'ONEA', sub: '77 90 2214', code: 'ONEA' },
  { icon: 'tv-outline', name: 'Bouquet TV', sub: 'Décodeur 4412', code: 'TV' },
  { icon: 'wifi-outline', name: 'Fibre', sub: 'Ligne 226 88', code: 'FIBRE' }
];

export const BILL_HISTORY = [
  { period: 'Juillet 2026', paid: 'Payée le 09/08', amount: '17 200 F' },
  { period: 'Juin 2026', paid: 'Payée le 11/07', amount: '15 980 F' },
  { period: 'Mai 2026', paid: 'Payée le 08/06', amount: '16 410 F' }
];

export function findBillerByCode(code: string): CorisBiller | undefined {
  for (const g of BILLERS) {
    const hit = g.items.find((b) => b.code === code);
    if (hit) return hit;
  }
  return undefined;
}

export function resolveBillerCategory(
  categoryCode: string | null | undefined,
  categoryLabel?: string | null
): { code: string; label: string; order: number } {
  const code = (categoryCode || 'OTHER').trim().toUpperCase() || 'OTHER';
  const meta = BILLER_CATEGORY_META[code] ?? BILLER_CATEGORY_META['OTHER'];
  return {
    code,
    label: (categoryLabel && categoryLabel.trim()) || meta.label,
    order: meta.order
  };
}
