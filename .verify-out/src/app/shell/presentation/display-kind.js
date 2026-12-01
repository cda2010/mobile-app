"use strict";
/**
 * Modèle de présentation shell — lie un *type de donnée* à un *pattern UI*.
 *
 * Les plugins ne choisissent pas le CSS : ils exposent des items avec un
 * `displayKind`. Le shell rend uniquement via les presenters correspondants.
 *
 * Composition distante : payment-2 `configuration.presentation` →
 * `GET /gateway/products/{code}/catalog?channel=MOBILE`.
 *
 * | displayKind      | Donnée typique     | UI                         | Search | Sous-liste |
 * |------------------|--------------------|----------------------------|--------|------------|
 * | FILTER_CHIPS     | catégories/canaux  | chips slide                | non*   | non        |
 * | SHORTCUT_SLIDE   | favoris / récents  | slide horizontal           | non    | non        |
 * | LEAF_LIST        | facturiers, rows   | 1× cm-card group + rows    | oui    | non        |
 * | SECTIONED_LIST   | InfoList groupée   | titres + groups            | opt.   | sections   |
 * | ENTRY_GRID       | services home      | grille icônes              | rare   | non        |
 * | DRILL_NAV        | taxonomie profonde | niveau + retour            | feuille| oui        |
 *
 * *FILTER_CHIPS filtre la liste sœur ; la search s’applique au LEAF_LIST.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeDisplayKind = normalizeDisplayKind;
exports.inferDisplayKind = inferDisplayKind;
exports.isSearchableKind = isSearchableKind;
exports.isSelectableGridKind = isSelectableGridKind;
const KNOWN_KINDS = new Set([
    'FILTER_CHIPS',
    'SHORTCUT_SLIDE',
    'LEAF_LIST',
    'SECTIONED_LIST',
    'ENTRY_GRID',
    'DRILL_NAV'
]);
/** Kind inconnu / vide → LEAF_LIST (apps anciennes). */
function normalizeDisplayKind(raw) {
    if (!raw)
        return 'LEAF_LIST';
    const n = raw.trim().toUpperCase().replace(/-/g, '_');
    return KNOWN_KINDS.has(n) ? n : 'LEAF_LIST';
}
/** Règles automatiques pour choisir un displayKind. */
function inferDisplayKind(opts) {
    switch (opts.role) {
        case 'filter':
            return 'FILTER_CHIPS';
        case 'shortcut':
            return 'SHORTCUT_SLIDE';
        case 'leaf':
            return 'LEAF_LIST';
        case 'sectioned':
            return 'SECTIONED_LIST';
        case 'entry':
            return (opts.count ?? 0) > 8 ? 'LEAF_LIST' : 'ENTRY_GRID';
        case 'drill':
            return 'DRILL_NAV';
    }
}
function isSearchableKind(kind) {
    return kind === 'LEAF_LIST' || kind === 'SECTIONED_LIST' || kind === 'DRILL_NAV';
}
/** Kind qui affiche une grille d’entrées (sélection = leaf). */
function isSelectableGridKind(kind) {
    return (kind === 'ENTRY_GRID' ||
        kind === 'SHORTCUT_SLIDE' ||
        kind === 'LEAF_LIST' ||
        kind === 'DRILL_NAV');
}
