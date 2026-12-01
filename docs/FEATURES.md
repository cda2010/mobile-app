# Catalogue fonctionnel des features — mobile-app

Document de référence métier : **quoi**, **pour qui**, **comment ça marche** (parcours utilisateur).  
La vérité technique reste dans le code (`src/app/plugins/`) et payment-2.

| Légende backend | Signification |
|-----------------|---------------|
| **API** | Branché (ou partiellement) sur payment-2 / gateway |
| **Démo** | État local in-memory — UI et parcours prêts, à brancher ensuite |

---

## Sommaire

1. [Paiements & transferts](#1-paiements--transferts)
2. [Cartes & cash](#2-cartes--cash)
3. [Épargne & budget](#3-épargne--budget)
4. [Wallet social & lifestyle](#4-wallet-social--lifestyle)
5. [Banque au quotidien](#5-banque-au-quotidien)
6. [Crédit & placements](#6-crédit--placements)
7. [Relation client & conformité](#7-relation-client--conformité)
8. [Outils transverses (tools)](#8-outils-transverses-tools)

---

## 1. Paiements & transferts

### Transfert (`transfer`) — API · `ACCOUNT_TRANSFER`
**Description.** Envoyer de l’argent vers un wallet ou un compte (Orange, Moov, banque, etc.).

**Fonctionnement.**
1. Choix du réseau / participant (catalogue payment-2).
2. Saisie bénéficiaire (ou carnet) + montant + motif.
3. Compte à débiter → récap → PIN/OTP.
4. Écran RESULT : Terminer, **Programmer ce paiement**, partager le reçu.

**Routes.** `/tabs/transfer`

---

### RTGS (`rtgs`) — API · `RTGS`
**Description.** Virement bancaire temps réel (gros montants, compte à compte).

**Fonctionnement.** Même logique journey que le transfert, produit `RTGS`, formulaires spécifiques banque.

**Routes.** `/rtgs`

---

### SWIFT (`swift`) — API · `SWIFT`
**Description.** Transfert international (coordonnées SWIFT/BIC).

**Fonctionnement.** Journey payment-2 dédié SWIFT → saisie + confirm + RESULT.

**Routes.** `/swift`

---

### Paiement facture (`bill-payment`) — API · `BILL_PAYMENT`
**Description.** Régler un facturier (SONABEL, ONEA, telecom, etc.).

**Fonctionnement.**
1. Catalogue facturiers (catégories, recherche).
2. Choix produit / référence abonné → inquiry éventuelle.
3. Montant → paiement → RESULT (éligible « Programmer »).

**Routes.** `/tabs/bills`

---

### Tutoriel première opération (shell) — Démo
**Description.** Overlay guidé pour le tout premier transfert ou paiement de facture.

**Fonctionnement.** Première visite `/tabs/transfer` ou `/tabs/bills` → coachmark (compte / destination / continuer, ou catalogue factures) → Passer / Terminer → flag `cm.firstOpTutorial.done.v2`. Relance : Profil → « Revoir le tutoriel », ou carte À faire sur l’accueil.

**Routes.** Overlay shell (pas de route dédiée) sur `/tabs/transfer`, `/tabs/bills`

---

### Wallet ↔ banque (`wallet-bank`) — API
**Description.** Alimentation ou retrait entre wallet et compte bancaire lié.

**Fonctionnement.** Choix sens (wallet→banque / banque→wallet) → montant → confirm.

---

### Crédit & forfaits (`airtime`) — API
**Description.** Achat de crédit téléphonique / forfaits.

**Fonctionnement.** Opérateur → numéro → offre/montant → paiement.

---

### Paiement QR (`qr`) — API
**Description.** Payer en scannant un QR marchand (ou afficher un QR).

**Fonctionnement.** Scan / saisie → montant → confirm.

**Routes.** `/qr`

---

### Checkout (`checkout`) — Tool · API
**Description.** Moteur de débit réutilisable (pas une tuile Services).

**Fonctionnement.** Une feature appelle le checkout ; l’utilisateur choisit le moyen de paiement et confirme.

**Routes.** `/checkout`

---

### Reprise d’opération (`resume`) — Tool · API
**Description.** Reprendre un paiement en cours via son identifiant.

**Fonctionnement.** Ouverture `/resume/:paymentId` → reprend le parcours gateway.

---

### Mes bénéficiaires (`beneficiaires`) — API · `MES_BENEFICIAIRES`
**Description.** Carnet de destinataires pour préremplir un transfert.

**Fonctionnement.**
1. Liste + recherche.
2. Ajout / édition : réseau → champs FSE (tél, compte…).
3. Depuis la liste : modifier ou lancer un transfert prérempli.

**Routes.** `/beneficiaires`, `/beneficiaires-add`

---

### Mes paiements programmés (`paiements-programmes`) — API · `SCHEDULED_PAYMENT`
**Description.** Mandats récurrents (loyer, facture, envoi hebdo).

**Fonctionnement.**
1. **Création** : depuis RESULT d’un paiement réussi → « Programmer » → fréquence + prochaine date.
2. **Liste** : actifs et suspendus.
3. **Détail** : Suspendre / Reprendre / Supprimer.

**Routes.** `/paiements-programmes`, `…-detail`, `…-create`

---

### Demander de l’argent (`demande-argent`) — Démo · `DEMANDE_ARGENT`
**Description.** Créer une demande de paiement (lien / rappel) pour se faire payer.

**Fonctionnement.** Créer (libellé, montant, note) → statut PENDING → le payeur paie (démo) → PAID ; ou annulation.

**Routes.** `/demande-argent`, `…-create`, `…-detail`

---

### Partage de frais (`split`) — Démo · `SPLIT`
**Description.** Diviser une dépense entre plusieurs personnes et suivre qui a payé.

**Fonctionnement.** Créer (titre, total, participants) → détail → cocher chaque participant au fur et à mesure → SETTLED quand tout est payé.

**Routes.** `/split`, `…-create`, `…-detail`

---

### Abonnements & prélèvements (`abonnements`) — Démo · `ABONNEMENTS`
**Description.** Voir et piloter les mandats d’abonnement (Netflix-like, assurance, etc.).

**Fonctionnement.** Liste filtrable → détail → Pause / Reprise / Annulation.

**Routes.** `/abonnements`, `…-detail`

---

### Recevoir un envoi (`diaspora`) — Démo · `DIASPORA`
**Description.** Suivre et collecter un envoi diaspora (WU, RIA, MoneyGram).

**Fonctionnement.** Liste des envois PENDING/READY → suivi par référence → marquer COLLECTED.

**Routes.** `/diaspora`, `/diaspora-track`

---

### Frais scolaires (`scolarite`) — Démo · `SCOLARITE`
**Description.** Payer les frais d’une école / trimestre.

**Fonctionnement.** Choisir l’école → élève, montant, terme → paiement démo → historique.

**Routes.** `/scolarite`, `/scolarite-pay`

---

### Cotisations & associations (`cotisations`) — Démo · `COTISATIONS`
**Description.** Gérer cotisations de clubs / associations / AE.

**Fonctionnement.** Créer une association (nom, montant) → détail → payer la cotisation (PAID/DUE).

**Routes.** `/cotisations`, `…-create`, `…-detail`

---

### Espace marchand (`marchand`) — Démo · `MARCHAND`
**Description.** Encaisser via un code / QR till et voir les paiements reçus.

**Fonctionnement.** Afficher le till + QR → partage du code → historique des encaissements du jour.

**Routes.** `/marchand`, `/marchand-history`

---

### Marketplace (`marketplace`) — Démo · `MARKETPLACE`
**Description.** Boutique d’offres partenaires (shopping, food, voyage, utilités) payables depuis le wallet.

**Fonctionnement.** Liste filtrée → détail → **Acheter** lance le checkout gateway (`MARKETPLACE` / `merchantCheckout` : moyen de paiement + OTP) → résultat → historique.

**Routes.** `/marketplace`, `/marketplace-detail`, `/marketplace-pay`, `/marketplace-orders`

---

## 2. Cartes & cash

### Cartes (`card`) — existant
**Description.** Parcours carte historique du shell.

**Routes.** `/card`

---

### Mes cartes (`multi-cartes`) — Démo · `MULTI_CARTES`
**Description.** Liste multi-cartes (physique / virtuelle), gel, demande de renouvellement.

**Fonctionnement.** Liste → détail → freeze on/off → renouveler (toast démo).

**Routes.** `/multi-cartes`, `…-detail`

---

### Contrôles carte (`carte-controles`) — Démo · `CARTE_CONTROLES`
**Description.** Sécurité carte : gel, e-com, étranger, sans contact, PAN virtuel masqué.

**Fonctionnement.** Toggles → page plafonds journaliers.

**Routes.** `/carte-controles`, `…-limits`

---

### Plafonds carte (`plafonds-carte`) — Démo · `PLAFONDS_CARTE`
**Description.** Plafonds par canal : ATM, POS, e-commerce, total journalier.

**Fonctionnement.** Ajuster chaque plafond → enregistrer.

**Routes.** `/plafonds-carte`

---

### Validation paiements 3DS (`validation-3ds`) — Démo · `VALIDATION_3DS`
**Description.** Approuver ou refuser un paiement carte en attente (SCA).

**Fonctionnement.** Notification / liste PENDING → détail marchand + montant → Approuver / Refuser.

**Routes.** `/validation-3ds`

---

### Paiement mobile (`wallet-pay`) — Démo · `WALLET_PAY`
**Description.** Lier Apple Pay / Google Pay (tokenization démo).

**Fonctionnement.** Deux CTA lier / délier.

**Routes.** `/wallet-pay`

---

### Retrait cash (`cash-withdrawal`) — API · `CASH_OUT`
**Description.** Retrait d’espèces via parcours payment-2.

**Routes.** `/retrait`

---

### Retrait sans carte (`retrait-code`) — Démo · `RETRAIT_CODE`
**Description.** Générer un code temporaire pour retirer au GAB sans carte.

**Fonctionnement.** Choisir montant → code affiché + expiration → liste des codes actifs.

**Routes.** `/retrait-code`, `…-active`

---

### Dépôt mobile (`depot-mobile`) — Démo · `DEPOT_MOBILE`
**Description.** Déposer du cash (code agence) ou un chèque (photo face/verso démo).

**Fonctionnement.** Choix type → saisie montant → historique PENDING/OK.

**Routes.** `/depot-mobile`, `…-cash`, `…-cheque`

---

### Chéquier (`cheque`) — existant
**Description.** Entrée chéquier historique.

**Routes.** `/cheque`

---

### Chéquier numérique (`chequier-num`) — Démo · `CHEQUIER_NUM`
**Description.** Demander un chéquier, voir les numéros, faire opposition.

**Fonctionnement.** Liste → demande nouveau carnet → opposition sur un chèque.

**Routes.** `/chequier-num`, `…-request`, `…-oppose`

---

### Ticket restaurant (`meal-ticket`) — Démo
**Description.** Soldes titres-resto, ajout, recharge, paiement.

**Routes.** `/meal-ticket`, `…-add`, `…-topup`, `…-pay`

---

### Carte carburant (`fuel-card`) — Démo
**Description.** Cartes carburant, recharge, bons.

**Routes.** `/fuel-card`, …

---

## 3. Épargne & budget

### Coffre (`coffre`) — API · `COFFRE`
**Description.** Épargne par objectif (créer, déposer via paiement).

**Fonctionnement.** Liste coffres → créer → détail → Déposer (checkout/journey).

**Routes.** `/coffre`, `…-create`, `…-detail`, `…-pay`

---

### Budget (`budget`) — Démo · `BUDGET`
**Description.** Enveloppes mensuelles par catégorie + enregistrement de dépenses.

**Fonctionnement.** Créer enveloppe (plafond) → détail → logger une dépense → barre de progression.

**Routes.** `/budget`, `…-create`, `…-detail`

---

### Insights dépenses (`insights`) — Démo · `INSIGHTS`
**Description.** Vue analytique du mois (total, catégories, top commerçants) liée au budget.

**Fonctionnement.** Accueil stats → drill-down catégorie → lien vers Budget.

**Routes.** `/insights`, `/insights-category`

---

### Défi épargne (`epargne-challenge`) — Démo · `EPARGNE_CHALLENGE`
**Description.** Challenge d’épargne (objectif + durée + versements).

**Fonctionnement.** Créer défi → verser (démo) → progression → DONE si objectif atteint.

**Routes.** `/epargne-challenge`, `…-create`, `…-detail`

---

### Livret & intérêts (`livret`) — Démo · `LIVRET`
**Description.** Solde livret, taux, intérêts YTD + simulateur.

**Fonctionnement.** Accueil soldes → simuler (montant × mois) → intérêts estimés.

**Routes.** `/livret`, `/livret-simulate`

---

### Épargne programmée (`savings`) — existant
**Description.** Parcours épargne programmée historique du shell.

---

### Tontine (`tontine`) — Démo
**Description.** Créer / rejoindre une tontine, cotiser.

**Routes.** `/tontine`, `…-create`, `…-join`, `…-detail`, `…-pay`

---

### Programme de fidélité (`fidelite`) — Démo · `LOYALTY`
**Description.** Points, niveaux (Bronze→Platine), catalogue de récompenses.

**Fonctionnement.** Accueil solde/niveau → échanger des points → historique gains/échanges. Bouton démo « gagner des points ».

**Routes.** `/fidelite`, `…-rewards`, `…-history`

---

### Parrainage (`parrainage`) — Démo · `PARRAINAGE`
**Description.** Inviter un proche avec un code perso, suivre les filleuls, gagner des points (parrain + filleul).

**Fonctionnement.** Accueil (code / stats / liste) → Inviter (nom + tél) ou saisir un code reçu → partage natif / presse-papiers. Toucher un filleul fait avancer PENDING → JOINED → REWARDED (démo).

**Routes.** `/parrainage`, `/parrainage-invite`, `/parrainage-code`

---

## 4. Wallet social & lifestyle

*(Demande d’argent, split, marchand, scolarité, cotisations, diaspora — déjà détaillés en §1.)*

### Assurance (`insurance`) — Démo
**Description.** Souscrire, contrats, sinistres, documents.

**Routes.** `/insurance`, …

---

## 5. Banque au quotidien

### RIB & IBAN (`rib`) — Démo · `RIB`
**Description.** Afficher et partager ses coordonnées pour recevoir un virement.

**Fonctionnement.** IBAN / BIC / banque → copier / partager → QR placeholder.

**Routes.** `/rib`

---

### E-relevés (`releves`) — Démo · `RELEVES`
**Description.** Relevés mensuels consultables + téléchargement PDF (démo).

**Fonctionnement.** Liste des périodes → détail (soldes + lignes) → « Télécharger PDF ».

**Routes.** `/releves`, `…-detail`

---

### Découvert (`decouvert`) — Démo · `DECOUVERT`
**Description.** Autorisation, montant utilisé, disponible ; demande d’augmentation.

**Fonctionnement.** Jauge d’utilisation → alerte si élevé → CTA demande (toast).

**Routes.** `/decouvert`

---

### Agences & GAB (`agences-gab`) — Démo · `AGENCES_GAB`
**Description.** Localiser une agence ou un distributeur.

**Fonctionnement.** Filtre Agence/GAB + ville → détail → Itinéraire (démo).

**Routes.** `/agences-gab`, `…-detail`

---

### Historique (`history`) — API
**Description.** Historique des transactions gateway.

**Routes.** `/history` (ou équivalent tabs)

---

### Compte (`account`) — existant
**Description.** Profil / infos compte côté shell.

---

### Liaison de compte (`account-link`) — API · `LINK`
**Description.** Lier un compte bancaire / wallet au parcours omnicanal.

**Routes.** `/link-account`

---

## 6. Crédit & placements

### Crédit personnel (`credit-perso`) — Démo · `CREDIT_PERSO`
**Description.** Offres, simulateur (mensualité), demande de prêt.

**Fonctionnement.** Voir offres → simuler montant/durée → soumettre une demande.

**Routes.** `/credit-perso`, `…-simulate`, `…-request`

---

### Crédit immobilier (`credit-immo`) — Démo · `CREDIT_IMMO`
**Description.** Suivi des prêts immo (capital restant, prochaine échéance, échéancier).

**Fonctionnement.** Liste des prêts → détail + échéances.

**Routes.** `/credit-immo`, `…-detail`

---

### Micro-crédit (`micro-credit`) — Démo · `MICRO_CREDIT`
**Description.** Score interne, montant éligible, demande d’offre.

**Fonctionnement.** Voir score / éligibilité → Demander une offre.

**Routes.** `/micro-credit`

---

### Placements (`placements`) — Démo · `PLACEMENTS`
**Description.** Catalogue OPCVM (risque, perf) + souscription démo.

**Fonctionnement.** Catalogue → détail fonds → souscrire.

**Routes.** `/placements`, `…-detail`, `…-subscribe`

---

## 7. Relation client & conformité

### Alertes intelligentes (`alertes`) — Démo · `ALERTES`
**Description.** Règles (solde bas, gros montant, facture due, budget dépassé) + fil de notifs.

**Fonctionnement.** Activer/désactiver règles, seuils → consulter notifications.

**Routes.** `/alertes`

---

### Aide & support (`support`) — Démo · `SUPPORT`
**Description.** Chat in-app + FAQ rapide.

**Fonctionnement.** Envoyer un message → réponse agent auto (démo) ; chips FAQ.

**Routes.** `/support`

---

### Réclamations (`reclamations`) — Démo · `RECLAMATIONS`
**Description.** Tickets formels (OPEN → IN_PROGRESS → CLOSED).

**Fonctionnement.** Créer → détail + messages → suivi statut.

**Routes.** `/reclamations`, `…-create`, `…-detail`

---

### Rendez-vous agence (`rdv-agence`) — Démo · `RDV_AGENCE`
**Description.** Prendre RDV dans une agence (motif, créneau).

**Fonctionnement.** Liste RDV → réserver (agence + date + motif).

**Routes.** `/rdv-agence`, `…-book`

---

### Mon dossier KYC (`kyc`) — Démo · `KYC`
**Description.** Statut identité (VALID / EXPIRING / EXPIRED) + mise à jour.

**Fonctionnement.** Voir statut pièce/adresse → soumettre une mise à jour (démo).

**Routes.** `/kyc`, `/kyc-update`

---

### Sécurité & appareils (`securite-compte`) — Démo · `SECURITE_COMPTE`
**Description.** Appareils connectés, biométrie, consentements marketing.

**Fonctionnement.** Révoquer un appareil ; toggles biométrie / consentements.

**Routes.** `/securite-compte`

---

### Authentification (`auth`) — existant
**Description.** Onboarding / login.

**Routes.** `/onboarding` (et flux auth shell)

---

## 8. Outils transverses (tools)

| Plugin | Rôle |
|--------|------|
| `checkout` | Débit générique pour les features |
| `resume` | Reprise d’un paiement existant |

Ces tools **n’apparaissent pas** dans le catalogue Services.

---

## Matrice rapide — backend

| Feature | Backend |
|---------|---------|
| Transfert, RTGS, SWIFT, Factures, Cash-out, Airtime, QR, LINK, Coffre, Bénéficiaires, Paiements programmés, Historique, Checkout, Resume | **API** |
| Fidélité, Budget, Insights, Split, Demande argent, Alertes, Support, Banque (RIB, relevés, 3DS, crédits…), Marchand, Scolarité, etc. | **Démo** |

---

## Accès utilisateur

- Onglet **Services** : tuiles groupées (Transferts, Paiements, Épargne, Compte, Avantages…).
- **Accueil** : tuiles `showOnHome` + quick actions.
- Deep-links : chaque route plugin (`/rib`, `/fidelite`, …) est montée au bootstrap via `mergePluginRoutes`.

---

## Évolutions typiques (hors doc)

1. Remplacer les services démo par des API payment-2.
2. Brancher Split / Demande d’argent / 3DS sur de vrais événements.
3. Exécuteur cron des paiements programmés.
4. Insights alimentés par l’historique gateway réel.
