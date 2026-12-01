/** Règles + types des quick actions — le catalogue vient des plugins. */

export type QuickActionTone = 'primary' | 'ink' | 'soft';

export interface QuickActionDef {
  id: string;
  label: string;
  icon: string;
  tone: QuickActionTone;
  route?: string;
  queryParams?: Record<string, string>;
  /** Ne peut pas être retiré des favoris. */
  locked?: boolean;
  /** Tri catalogue uniquement (non persisté). */
  order?: number;
}

export const QUICK_MIN = 4;
export const QUICK_MAX = 8;
export const QUICK_PAGE_SIZE = 4;

/** Défauts : Envoyer (verrouillé) + Recevoir + Retrait + Scanner. */
export const DEFAULT_QUICK_IDS: readonly string[] = [
  'send',
  'receive',
  'withdraw',
  'scan'
];

export function findInCatalog(
  catalog: readonly QuickActionDef[],
  id: string
): QuickActionDef | undefined {
  return catalog.find((a) => a.id === id);
}

/**
 * Normalise une sélection : locked en tête, uniques, clamp [MIN, MAX].
 */
export function normalizeQuickIds(
  ids: string[] | null | undefined,
  catalog: readonly QuickActionDef[]
): string[] {
  const find = (id: string) => findInCatalog(catalog, id);
  const locked = catalog.filter((a) => a.locked).map((a) => a.id);
  const seen = new Set<string>();
  const out: string[] = [];

  for (const id of locked) {
    if (find(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }

  for (const id of ids || []) {
    if (!find(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= QUICK_MAX) break;
  }

  for (const id of DEFAULT_QUICK_IDS) {
    if (out.length >= QUICK_MIN) break;
    if (seen.has(id)) continue;
    if (!find(id)) continue;
    seen.add(id);
    out.push(id);
  }

  for (const a of catalog) {
    if (out.length >= QUICK_MIN) break;
    if (seen.has(a.id)) continue;
    seen.add(a.id);
    out.push(a.id);
  }

  return out.slice(0, QUICK_MAX);
}
