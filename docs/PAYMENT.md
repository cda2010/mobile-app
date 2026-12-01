# Paiements mobile — checkout vs Payment-2

## Pourquoi

Deux façons de « payer » dans l’app. Les mélanger casse l’UX (double PIN) ou court-circuite l’orchestration gateway.

## Décision rapide

| Cas | Mécanisme | PIN / succès |
|-----|-----------|--------------|
| Débit local d’une feature (recharge carte, ticket resto…) | **Checkout tool** | `/checkout` → PIN → `commit()` → `/confirm` |
| Transfert / facture / produit orchestré P2 | **Journey + gateway** | `p2-journey-renderer` + écrans API (`ENTER_OTP`, `SUCCESS`…) |
| Succès sans débit (confirmation pure) | **`/confirm` seul** | state de navigation, pas de checkout |

## Checkout (tool)

- Plugin : `CheckoutPlugin` (`kind: 'tool'`) — route `/checkout`, **pas** dans Services
- API : `CheckoutService.start(request)`
- Contrat : `checkout.types.ts` → `CheckoutRequest`

Flux :

1. Feature construit le résumé + `commit`
2. `checkout.start(...)` → session + navigate `/checkout`
3. PIN OK → `complete()` appelle `commit`
4. Event `CHECKOUT_SUCCEEDED` → `/confirm`
5. Annulation → `CHECKOUT_CANCELLED` + `returnTo`

Exemple réel (`fuel-card-recharge`) :

```ts
this.checkout.start({
  pluginId: 'fuel-card',
  intent: 'recharge',
  amount: amt,
  title: 'Recharger une carte',
  successBody: '...',
  returnTo: '/fuel-card',
  payload: { cardId, amount: amt },
  commit: () => {
    const updated = this.store.recharge(cardId, amt);
    if (!updated) throw new Error('recharge_failed');
  }
});
```

Si `commit` throw : on reste sur checkout (pas de succès).

Autres call sites : `meal-ticket-pay`, `meal-ticket-topup`.

## Journey Payment-2 + gateway

- Client : `Payment2ApiClient`
- UI : `P2JourneyRendererComponent` (`shared/components/`)
- Session : `JourneySessionService`
- Produits typiques : `TRANSFER`, `BILL_PAYMENT` (journey codes côté API)

Flux facture (résumé) :

1. `getJourney('BILL_PAYMENT', 'BILL_PAY')` + catalogue billers
2. Réponses utilisateur dans le renderer (steps journey)
3. `startBillPayment(...)` → `IntegrationScreen`
4. Boucle `submitGatewayAction` / OTP / SUCCESS|FAILURE
5. Events `PAYMENT_*` — **pas** de `CheckoutService`

Transfer : même renderer / pattern journey (onglet + flows shell).

## Do / Don’t

- **Do** : checkout pour features dont le métier est local (store plugin) et le PIN est générique
- **Do** : gateway pour tout ce qui doit passer par payment-2 (idempotence, connecteurs, statut ambigu)
- **Don’t** : enchaîner checkout **et** PIN journey pour le même paiement
- **Don’t** : appeler les connecteurs bill/transfer depuis le mobile

## Sources

- `src/app/plugins/checkout/`
- `src/app/core/api/payment2-api.client.ts`
- `src/app/shared/components/p2-journey-renderer.component.ts`
- `src/app/shell/confirm/confirm.page.ts`
