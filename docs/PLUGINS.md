# Plugins

## Pourquoi

Le shell (home, Services, tabs, profil) ne connaît pas le métier. Chaque feature s’enregistre comme **plugin** et expose routes + entrées UI. Les outils transverses (checkout) existent aussi en plugin mais **sans** exposition catalogue.

## Contrat

Deux bases dans `src/app/plugins/_shared/` :

| Base | `kind` | Exposé Services / home / quick / tabs / menu hub |
|------|--------|--------------------------------------------------|
| `CatalogPlugin` | `feature` | oui (via `services()`, `quickActions()`, etc.) |
| `ToolPlugin` | `tool` | **non** — routes + messages + capabilities seulement |

Interface SDK : `MobilePlugin` (`@coris/plugin-sdk`).

Enregistrement : `src/app/app.config.ts` → `PluginManagerService.register(...)` puis `bootstrap()` + `mergePluginRoutes`.

**Ordre** : enregistrer les tools **avant** les features (ex. `CheckoutPlugin` en premier).

## Checklist — nouveau CatalogPlugin

1. Dossier `src/app/plugins/<id>/`
2. Classe `extends CatalogPlugin` avec `id`, `name`
3. `routes()` — `parent: 'tabs' | 'root'`, `loadComponent`
4. Au besoin : `services()`, `menu()`, `quickActions()`, `flows()`, `tabs()`, `infoLists()`
5. `i18n.ts` + `messages()`
6. `capabilities()` / `permissions()`
7. `plugins.register(new XxxPlugin())` dans `app.config.ts`
8. Appels métier uniquement via `Payment2ApiClient` (ou services locaux + **checkout** pour un débit feature)

Exemple minimal (structure) :

```ts
export class MonPlugin extends CatalogPlugin {
  readonly id = 'mon-plugin';
  readonly name = 'Mon plugin';

  override routes(): PluginRoute[] {
    return [{
      path: 'mon-plugin',
      parent: 'tabs',
      loadComponent: () =>
        import('./pages/home/home.page').then((m) => m.HomePage)
    }];
  }

  override services(): PluginServiceEntry[] {
    return [{
      id: 'mon-plugin',
      label: 'Mon service',
      icon: 'cube-outline',
      pluginId: this.id,
      route: '/tabs/mon-plugin',
      order: 40,
      enabled: true,
      showOnHome: true
    }];
  }
}
```

## Checklist — ToolPlugin

1. `extends ToolPlugin`
2. `routes()` seulement (pas de `services` / home)
3. Exposer une **API injectable** (`XxxService`) que les features appellent
4. Référence : `CheckoutPlugin` + `CheckoutService`

## Do / Don’t

- **Do** : une feature = un `CatalogPlugin` ; un parcours réutilisable sans tuile = `ToolPlugin`
- **Do** : lazy-load des pages via `loadComponent`
- **Don’t** : HttpClient métier parallèle — passer par `Payment2ApiClient`
- **Don’t** : mettre checkout / confirm dans le catalogue Services

## Sources

- `src/app/plugins/_shared/catalog-plugin.ts`
- `src/app/plugins/_shared/tool-plugin.ts`
- `src/app/core/plugin/plugin-manager.service.ts`
- `src/app/app.config.ts`
- Exemples : `bill-payment`, `transfer`, `fuel-card`, `checkout`
