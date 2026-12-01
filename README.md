# Paiement 2 Mobile

Shell Ionic / Angular / Capacitor — plugins métier enfichables.

## Démarrage

```bash
cd mobile-app
npm install
npm start
```

App : http://127.0.0.1:4205  
API Payment-2 (dev) : http://127.0.0.1:8080

## Architecture

- `src/app/core` — Auth, SecureStorage, EventBus, PluginManager, Payment2ApiClient, Journey, Idempotence
- `src/app/shell` — Accueil, tabs, profil, présentation (`displayKind`)
- `src/app/plugins` — Features (`CatalogPlugin`) + tools (`ToolPlugin`, ex. checkout)
- `src/app/shared` — Design system (`p2-*`), journey renderer, modèles

## Documentation développeur

Contrats d’intégration (plugins, UI catalogue, paiements, factures) :

→ **[docs/README.md](./docs/README.md)**

## Règle

Les plugins appellent **uniquement** l'API Paiement 2 — jamais les connecteurs externes.
