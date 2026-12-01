"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapGatewayCatalogSection = mapGatewayCatalogSection;
exports.mapGatewayCatalogItem = mapGatewayCatalogItem;
exports.mapGatewayCatalogSections = mapGatewayCatalogSections;
const display_kind_1 = require("./display-kind");
/** Gateway section → modèle shell (kind normalisé). */
function mapGatewayCatalogSection(sec, opts) {
    const displayKind = (0, display_kind_1.normalizeDisplayKind)(sec.displayKind);
    return {
        id: sec.id,
        displayKind,
        title: sec.title || undefined,
        items: (sec.items || []).map(mapGatewayCatalogItem),
        searchable: sec.searchable ?? displayKind === 'LEAF_LIST',
        pageable: sec.pageable ?? displayKind === 'LEAF_LIST',
        hasMore: !!sec.hasMore,
        loading: !!sec.loading,
        selectedId: displayKind === 'FILTER_CHIPS'
            ? (opts?.selectedFilterId ?? sec.selectedId ?? null)
            : sec.selectedId ?? null,
        dataSource: sec.dataSource || undefined,
        bindsTo: sec.bindsTo || undefined
    };
}
function mapGatewayCatalogItem(it) {
    return {
        id: it.id,
        label: it.label,
        sub: it.sub || undefined,
        icon: it.icon || undefined,
        value: it.value || undefined,
        meta: it.meta || { code: it.id }
    };
}
function mapGatewayCatalogSections(sections, opts) {
    return (sections || []).map((s) => mapGatewayCatalogSection(s, opts));
}
