"use strict";
/** Règles + types des quick actions — le catalogue vient des plugins. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_QUICK_IDS = exports.QUICK_PAGE_SIZE = exports.QUICK_MAX = exports.QUICK_MIN = void 0;
exports.findInCatalog = findInCatalog;
exports.normalizeQuickIds = normalizeQuickIds;
exports.QUICK_MIN = 4;
exports.QUICK_MAX = 8;
exports.QUICK_PAGE_SIZE = 4;
/** Défauts : Envoyer (verrouillé) + Recevoir + Retrait + Scanner. */
exports.DEFAULT_QUICK_IDS = [
    'send',
    'receive',
    'withdraw',
    'scan'
];
function findInCatalog(catalog, id) {
    return catalog.find((a) => a.id === id);
}
/**
 * Normalise une sélection : locked en tête, uniques, clamp [MIN, MAX].
 */
function normalizeQuickIds(ids, catalog) {
    const find = (id) => findInCatalog(catalog, id);
    const locked = catalog.filter((a) => a.locked).map((a) => a.id);
    const seen = new Set();
    const out = [];
    for (const id of locked) {
        if (find(id) && !seen.has(id)) {
            seen.add(id);
            out.push(id);
        }
    }
    for (const id of ids || []) {
        if (!find(id) || seen.has(id))
            continue;
        seen.add(id);
        out.push(id);
        if (out.length >= exports.QUICK_MAX)
            break;
    }
    for (const id of exports.DEFAULT_QUICK_IDS) {
        if (out.length >= exports.QUICK_MIN)
            break;
        if (seen.has(id))
            continue;
        if (!find(id))
            continue;
        seen.add(id);
        out.push(id);
    }
    for (const a of catalog) {
        if (out.length >= exports.QUICK_MIN)
            break;
        if (seen.has(a.id))
            continue;
        seen.add(a.id);
        out.push(a.id);
    }
    return out.slice(0, exports.QUICK_MAX);
}
