/** Ported from app/src/data/format.ts */
export function formatAmount(n: number): string {
  if (!Number.isFinite(n)) return '';
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatFcfa(n: number): string {
  return `${formatAmount(n)} F`;
}

/** Parse un montant saisi avec espaces / NBSP / virgule. */
export function parseAmount(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : NaN;
  }
  const s = String(raw ?? '')
    .replace(/[\s\u00a0\u202f]/g, '')
    .replace(',', '.')
    .trim();
  if (!s) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Reformate une saisie live : ne garde que les chiffres, séparateurs de milliers.
 * Ex. "10000" → "10 000".
 */
export function formatAmountInput(raw: string): string {
  const digits = String(raw ?? '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return formatAmount(Number(digits));
}
