# Documentation développeur — mobile-app

Contrats d’intégration pour écrire un plugin ou brancher un paiement. La vérité détaillée reste dans le code ; ces pages expliquent **quoi utiliser quand**.

| Doc | Quand la lire |
|-----|----------------|
| [FEATURES.md](./FEATURES.md) | **Catalogue métier** : toutes les features + fonctionnement |
| [PLUGINS.md](./PLUGINS.md) | Nouveau plugin feature ou tool |
| [PRESENTATION.md](./PRESENTATION.md) | Listes / catalogues UI (`displayKind`) |
| [PAYMENT.md](./PAYMENT.md) | Checkout tool vs journey Payment-2 |
| [BILL_CATALOG.md](./BILL_CATALOG.md) | Catalogue facturiers + API gateway |

## Stack locale

| Processus | Port / URL |
|-----------|------------|
| mobile-app | http://127.0.0.1:4205 |
| payment-2 API | http://127.0.0.1:8080 (`/api/v1`, `/api/v1/gateway`) |

```bash
cd mobile-app && npm install && npm start
```

Règle d’or : les plugins appellent **uniquement** `Payment2ApiClient` (API Paiement 2), jamais les connecteurs externes.
