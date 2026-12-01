import type { GatewayCatalogItem, GatewayCatalogSection } from '../../shared/models/gateway.models';
import {
  normalizeDisplayKind,
  type CatalogItem,
  type CatalogSection
} from './display-kind';

/** Gateway section → modèle shell (kind normalisé). */
export function mapGatewayCatalogSection(
  sec: GatewayCatalogSection,
  opts?: { selectedFilterId?: string | null }
): CatalogSection {
  const displayKind = normalizeDisplayKind(sec.displayKind);
  return {
    id: sec.id,
    displayKind,
    title: sec.title || undefined,
    items: (sec.items || []).map(mapGatewayCatalogItem),
    searchable: sec.searchable ?? displayKind === 'LEAF_LIST',
    pageable: sec.pageable ?? displayKind === 'LEAF_LIST',
    hasMore: !!sec.hasMore,
    loading: !!sec.loading,
    selectedId:
      displayKind === 'FILTER_CHIPS'
        ? (opts?.selectedFilterId ?? sec.selectedId ?? null)
        : sec.selectedId ?? null,
    dataSource: sec.dataSource || undefined,
    bindsTo: sec.bindsTo || undefined
  };
}

export function mapGatewayCatalogItem(it: GatewayCatalogItem): CatalogItem {
  return {
    id: it.id,
    label: it.label,
    sub: it.sub || undefined,
    icon: it.icon || undefined,
    value: it.value || undefined,
    meta: it.meta || { code: it.id }
  };
}

export function mapGatewayCatalogSections(
  sections: GatewayCatalogSection[] | null | undefined,
  opts?: { selectedFilterId?: string | null }
): CatalogSection[] {
  return (sections || []).map((s) => mapGatewayCatalogSection(s, opts));
}
