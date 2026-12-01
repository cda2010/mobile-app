# Guide développeur — créer un nouveau plugin mobile

Ce guide décrit comment ajouter un plugin **feature** dans `mobile-app`, en prenant **Coffre** comme référence complète (UI locale + paiement payment-2).

---

## 1. Vue d’ensemble

| Élément | Rôle |
|--------|------|
| Dossier `src/app/plugins/<id>/` | Code du plugin (pages, i18n, produit) |
| Classe `*Plugin extends CatalogPlugin` | Déclare routes, Services, capabilities, messages |
| `app.config.ts` | **Une** ligne `plugins.register(new XxxPlugin())` |
| payment-2 (optionnel) | Produit catalogue + BPMN si argent / OTP |

**Règle d’or :** ajouter ou retirer un plugin = dossier + register. Les routes ne vont **pas** dans `app.routes.ts` : elles sont montées au bootstrap via `plugin.routes()` → `mergePluginRoutes`.

```
Boot
  → register(plugins…)
  → plugins.bootstrap()          // remote enable, i18n, capabilities
  → mergePluginRoutes(…)         // /coffre, /coffre-pay, …
```

---

## 2. Checklist rapide (copier-coller)

```
[ ] Créer src/app/plugins/<id>/
[ ] <id>.plugin.ts          (extends CatalogPlugin)
[ ] product.ts              (code produit payment-2, si applicable)
[ ] i18n.ts                 (fr = clés, en = traductions)
[ ] pages/…                 (standalone Ionic)
[ ] Register dans app.config.ts
[ ] (Optionnel) entrée getMobileConfig() fallback
[ ] (Optionnel) produit Flyway + CatalogProductResolver côté payment-2
[ ] ng build
```

---

## 3. Arborescence type (exemple Coffre)

```
src/app/plugins/coffre/
├── coffre.plugin.ts          # Contrat plugin (obligatoire)
├── product.ts                # COFFRE_PRODUCT_CODE
├── i18n.ts                   # Messages FR/EN
├── data.ts                   # Modèles / seed démo (optionnel)
├── coffres.service.ts        # État runtime (optionnel)
└── pages/
    ├── coffre/               # Liste
    ├── coffre-create/        # Création
    ├── coffre-detail/        # Détail + CTA « Déposer »
    └── coffre-pay/           # Parcours gateway (payment-2)
```

**Conventions de nommage**

| Concept | Convention | Exemple |
|---------|------------|---------|
| Dossier / `id` | kebab-case | `coffre` |
| Classe | PascalCase + `Plugin` | `CoffrePlugin` |
| Code produit | SCREAMING_SNAKE | `COFFRE` |
| Route path | kebab, sans `/` initial | `coffre-pay` → URL `/coffre-pay` |
| Service catalogue | kebab | `coffre-svc` |

---

## 4. Classe plugin — contrat minimal

Fichier de référence : `plugins/coffre/coffre.plugin.ts`.

```ts
import { CatalogPlugin } from '../_shared/catalog-plugin';
import { MESSAGES } from './i18n';
import { COFFRE_FALLBACK_NAME, COFFRE_PRODUCT_CODE } from './product';
import {
  PluginCapability,
  PluginRoute,
  PluginServiceEntry
} from '@coris/plugin-sdk';

export class CoffrePlugin extends CatalogPlugin {
  readonly id = 'coffre';       // unique, = nom du dossier
  readonly name = 'Coffre';

  override routes(): PluginRoute[] { /* … */ }
  override services(): PluginServiceEntry[] { /* … */ }
  override messages() { return MESSAGES; }
  override capabilities(): PluginCapability[] { /* … */ }

  // Optionnels : menu(), quickActions(), tabs(), flows(), permissions()
}
```

### 4.1 `routes()`

```ts
{
  path: 'coffre-pay',
  parent: 'root',   // 'root' → /coffre-pay  |  'tabs' → /tabs/…
  loadComponent: () =>
    import('./pages/coffre-pay/coffre-pay.page').then((m) => m.CoffrePayPage)
}
```

- Toujours du **lazy** `loadComponent`.
- Ne pas préfixer le path avec `/`.

### 4.2 `services()` — apparition dans Services / Accueil

```ts
{
  id: 'coffre-svc',
  label: 'Coffre',
  icon: 'lock-closed-outline',
  pluginId: this.id,
  route: '/coffre',
  order: 12,
  enabled: true,
  showOnHome: false,   // true → grille Accueil
  group: 'Épargne',    // section Services (libellé exact)
  sub: 'Épargne bloquée'
}
```

**Groupes Services connus** (ordre shell) :  
`Transferts` · `Transfert International` · `Paiements` · `Banque` · `Épargne` · `Mobilité` · `Compte`

- Avec `group` → visible sous **Services** (sauf si `showOnHome: true`).
- Sans `group` (ou `showOnHome: true`) → Accueil.

### 4.3 `capabilities()` — lien produit payment-2 ↔ route

```ts
{
  id: COFFRE_PRODUCT_CODE,     // doit matcher catalog_de_service.code
  aliases: ['VAULT', 'SAFE'],
  label: COFFRE_FALLBACK_NAME,
  route: '/coffre',
  icon: 'lock-closed-outline'
  // optionnel : historyFilter, accountAction
}
```

Utilisé par `PluginLauncherService.openByProduct(code)` et l’historique.

### 4.4 `messages()` / `i18n.ts`

- Les chaînes FR sont les **clés** (`'Créer un coffre'`).
- Le bloc `en` mappe ces clés vers l’anglais.
- Pas besoin de toucher `core/i18n/messages.ts` pour le spécifique plugin.

---

## 5. Enregistrement (`app.config.ts`)

```ts
import { CoffrePlugin } from './plugins/coffre/coffre.plugin';
// …
plugins.register(new CoffrePlugin());
```

Optionnel — fallback si l’API `GET …/mobile/config` est absente (`payment2-api.client.ts`) :

```ts
{ id: 'coffre', enabled: true, version: '1.0.0', menu: { label: 'Coffre', icon: 'lock-closed' } }
```

Un plugin **non listé** dans la config distante reste en général chargé ; `{ enabled: false }` le coupe.

---

## 6. Deux niveaux de plugin

### A. UI seule (ex. liste / création Coffre, Tontine)

Pages Ionic + service local. Pas d’appel gateway. Suffisant pour un MVP métier hors paiement.

### B. Paiement réel (ex. `coffre-pay`)

Même schéma que **facture** / **account-link** :

```
startProduct(CODE) → driver.drive(screen)
  → p2-journey-renderer (GATEWAY_FORM / PIN / RESULT)
  → driver.submit(…, 'SUBMIT_FORM' | 'SUBMIT_OTP', data)
  → onDone() si SUCCESS
```

Pièces obligatoires dans la page pay :

| Dépendance | Rôle |
|------------|------|
| `Payment2ApiClient.startProduct` | Crée le paiement |
| `GatewayScreenDriverService` | Empile / pilote les `IntegrationScreen` |
| `JourneySessionService` | Answers + étape affichée |
| `P2JourneyRendererComponent` | UI gateway + `cm-funding-source` |
| `CmJourneyBackButtonComponent` | Retour (pile ou abandon) |
| `IdempotencyService` | Clé de démarrage |
| `product.ts` | `XXX_PRODUCT_CODE` |

Extraire montant / ids métier via **queryParams** (Coffre : `coffreId`, `amount`, `coffreName`), les passer dans `startProduct` et `session.patchAnswers`.

Référence : `plugins/coffre/pages/coffre-pay/coffre-pay.page.ts` et `plugins/account-link/pages/link-account/link-account.page.ts`.

---

## 7. Côté payment-2 (si argent / OTP)

Sans produit catalogue, `startProduct('COFFRE')` échoue.

### 7.1 Migration Flyway (ex. `V98__catalog_product_coffre.sql`)

À prévoir typiquement :

1. `catalog_de_service` (`code = 'COFFRE'`, catégorie `SAVINGS`, status `PUBLISHED`)
2. `catalog_de_service_version` (`workflow_key`, `configuration` JSON)
3. Provider hôte + `provider_service_type` + `payment_flow` (BPMN, ex. `merchantCheckout`)
4. Casting `participants` / `roles` (`PAYER` ou `SOURCE`)
5. `bindings` → formulaires (`provider-bill-select-pay`, OTP…)
6. `gateway.copyRequestFields` (montant, `customerReference`, champs métier)
7. `presentation.sections` avec `bindsTo: payProvider` si choix de moyen mid-flow

### 7.2 Resolver Java

Dans `CatalogProductResolver.mapToServiceType`, mapper le code produit vers un `ServiceTypeCode` (Coffre → `PAYEMENT`) :

```java
case "CHECKOUT", "PAYMENT", "PAYEMENT", "COFFRE", "VAULT" -> ServiceTypeCode.PAYEMENT;
```

Ajouter un test dans `CatalogProductResolverTest`.

### 7.3 Alignement mobile ↔ backend

| Mobile | payment-2 |
|--------|-----------|
| `product.ts` → `COFFRE` | `catalog_de_service.code` |
| `capabilities().id` | même code |
| `startProduct` body keys | `gateway.copyRequestFields` |
| Mid-flow `cm-funding-source` | casting `PAYER` + section `bindsTo: payProvider` |

---

## 8. Patterns UI shell à réutiliser

| Besoin | Composant |
|--------|-----------|
| Liste / grille catalogue | `cm-catalog-sections` |
| Moyen de paiement / compte à débiter | `cm-funding-source` (ou wrappers debit / pay-method) |
| Formulaire gateway | `p2-dynamic-form` via `p2-journey-renderer` |
| Retour parcours | `cm-journey-back-button` |
| Header immersif | classes `cm-gradient`, `cm-page`, `cm-card` |

Ne pas réinventer une barre de recherche / filtres : s’appuyer sur `cm-filter-chips` + champ search du catalogue.

---

## 9. Ordre de travail recommandé

1. **Squelette** — dossier + `plugin.ts` + `i18n` + page liste vide + register → visible dans Services.
2. **Parcours UI** — create / detail / navigation.
3. **Produit payment-2** — migration + resolver + restart API.
4. **Page `*-pay`** — `startProduct` + renderer + submit OTP.
5. **Post-succès** — maj état local / navigation retour (ex. crédit solde coffre).
6. **Polish** — quick action, historyFilter, e2e si besoin.

---

## 10. Pièges fréquents

| Piège | Correctif |
|-------|-----------|
| Route déclarée dans `app.routes.ts` | Uniquement dans `plugin.routes()` |
| `group: 'epargne'` | Utiliser le libellé exact `Épargne` |
| Capability `id` ≠ code catalogue | Alignement strict avec payment-2 |
| Démarrer le paiement sans `idempotencyKey` | Toujours via `IdempotencyService` |
| Oublier `driver.clearHistory()` / `stopPolling()` | Reset à l’abandon et au `ngOnDestroy` |
| Présentation `payMethods` affichée sur une liste catalogue | Filtrer `bindsTo !== 'payProvider'` hors étape pay (voir bill-payment) |
| Icône Ionic inexistante | Vérifier ionicons (`lock-closed-outline`, etc.) |

---

## 11. Vérification

```bash
cd mobile-app
npx ng build --configuration=development
```

Manuel :

1. **Services → [groupe] → [label]** ouvre la route.
2. Si paiement : démarrer un dépôt → écran moyen de paiement → OTP → RESULT.
3. Retour arrière : écran précédent puis intro / liste (pas sortie brutale de l’app).

---

## 12. Références code

| Sujet | Chemin |
|-------|--------|
| Base plugin | `plugins/_shared/catalog-plugin.ts` |
| Exemple complet | `plugins/coffre/` |
| Pay gateway mince | `plugins/account-link/pages/link-account/` |
| Register | `app.config.ts` |
| Produit COFFRE | `payment-2/.../V98__catalog_product_coffre.sql` |
| Mapping type | `CatalogProductResolver.java` |

---

*Dernière mise à jour : aligné sur le plugin Coffre (UI + produit `COFFRE` / `merchantCheckout`).*
