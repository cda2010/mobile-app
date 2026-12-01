# Catalogue facturiers & parcours produit

## Chaîne mobile

```
Catalogue (displayKind, channel=MOBILE)
    → choix facturier
    → GET /billers/{code}/products
    → 1 produit : démarrage immédiat
      N produits : picker (LEAF_LIST)
    → POST /bill-payment { billerCode, productCode }
    → IntegrationScreen (FORM / OTP / SUCCESS…)
    → GATEWAY_FORM (p2-dynamic-form) / PIN / RESULT
```

Chaque **produit** porte `journeyCode` (`PREPAID` | `OPEN_BILLS`), `lookupMode`, `amountPolicy` et les schémas UI (`lookupFields` / `confirmFields` / `amountFields`). Le BPMN `providerBillPay` + bindings `BILLER_PRODUCT` matérialisent les écrans.

## Rendu gateway (mobile)

| Besoin | Comportement |
|--------|----------------|
| Champs | `fields` + Form.io `components[]` (SELECT, CHECKBOX, options) |
| PREPAID montant | `amountFields` injectés dans le premier FORM si absents |
| WAIT / REDIRECT | poll `GET /payments/{id}` ; ouverture `url` si REDIRECT |
| OTP | `otpLength` (défaut 6) ; copy SMS, pas Face ID |

Widgets : `p2-dynamic-form` (TEXT / NUMBER / MONEY / PHONE / EMAIL / DATE / **SELECT** / **CHECKBOX**).

## API

| Étape | Endpoint |
|-------|----------|
| Catalogue | `GET /products/BILL_PAYMENT/catalog?channel=MOBILE` |
| Produits | `GET /billers/{billerKey}/products` |
| Démarrage | `POST /bill-payment` |
| Suite | `POST /payments/{id}/actions` (`SUBMIT_FORM` / `SUBMIT_OTP`) |
| Poll | `GET /payments/{id}` |

## Fichiers

- `bill-payment-home.page.ts` — orchestration + enrichissement PREPAID + poll
- `p2-journey-renderer` — catalogue / picker / `GATEWAY_FORM` / OTP
- `p2-dynamic-form` — widgets champ
- `gateway-form.mapper.ts` — API / Form.io → `JourneyField`
