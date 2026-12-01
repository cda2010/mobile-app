# Présentation shell (`displayKind`)

## Pourquoi

Les plugins ne choisissent pas le CSS des listes. Ils exposent des **données** + un `displayKind` ; le shell rend via des presenters partagés. La **composition** (ordre des sections, sources) vient de payment-2 pour le canal **MOBILE**.

## Flux mobile

```
GET /api/v1/gateway/products/BILL_PAYMENT/catalog?channel=MOBILE
        ↓
mapGatewayCatalogSections()  (+ normalizeDisplayKind)
        ↓
CatalogSection[]
        ↓
cm-catalog-sections  →  cm-shortcut-slide | cm-filter-chips | cm-leaf-list | cm-entry-grid
```

- Page : `bill-payment-home` (`ACCESS_CHANNEL = 'MOBILE'`)
- Renderer : `p2-journey-renderer` → `<cm-catalog-sections [sections]="resolvedCatalogSections">`
- Fallback : si `sections` vides → favoris locaux + `/biller-categories` + `/billers`

## Contrat

```ts
type DisplayKind =
  | 'FILTER_CHIPS'
  | 'SHORTCUT_SLIDE'
  | 'LEAF_LIST'
  | 'SECTIONED_LIST'
  | 'ENTRY_GRID'
  | 'DRILL_NAV';
```

Kind inconnu → `normalizeDisplayKind` → `LEAF_LIST`.

| displayKind | Presenter |
|-------------|-----------|
| `FILTER_CHIPS` | `cm-filter-chips` |
| `SHORTCUT_SLIDE` | `cm-shortcut-slide` |
| `LEAF_LIST` | `cm-leaf-list` (+ search si `searchable`) |
| `ENTRY_GRID` | `cm-entry-grid` |
| autres | fallback `cm-leaf-list` |

## Backend

Config produit : `configuration.presentation` + overlays `channelDefaults.MOBILE.presentation`  
Admin : payment-front → Catalogue de services → **Présentation catalogue**.

## Sources

- `src/app/shell/presentation/`
- `src/app/plugins/bill-payment/pages/bill-payment-home/`
- `src/app/core/api/payment2-api.client.ts` → `getProductCatalog`
