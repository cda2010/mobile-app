import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { I18nService } from '../i18n/i18n.service';
import { IdempotencyService } from '../idempotency/idempotency.service';
import { ApprovalDetail } from '../../shared/models/approval.models';
import {
  CatalogProduct,
  CatalogProductCasting,
  MobileConfig,
  ProductJourney
} from '../../shared/models/payment.models';
import {
  GatewayBiller,
  GatewayBillerCategory,
  GatewayBillerPage,
  GatewayBillerProduct,
  GatewayCatalogLayout,
  GatewayTransactionPage,
  GatewayTransferDestination,
  IntegrationScreen,
  StartBillPaymentRequest,
  StartProductRequest
} from '../../shared/models/gateway.models';

export interface EnrolementOperateur {
  code: string;
  libelle: string;
  codeFse: string;
  famille: string;
}

export interface EnrolementIndicatif {
  code: string;
  nom: string;
  indicatif: string;
}

export interface AppareilVue {
  id: string;
  appareilId: string;
  nom: string;
  plateforme: string;
  statut: string;
  vuLe: string;
  courant: boolean;
}

export interface EnrolementVue {
  id?: string;
  etape: string;
  maison?: string;
  nom?: string;
  numeroCompte?: string;
  code?: string;
  choix?: { maison: string; libelle: string }[];
  recap?: { libelle: string; valeur: string }[];
  connu?: boolean;
  identifiant?: string;
}

export interface EnrolementChamp {
  code: string;
  libelle: string;
  type: string;
  requis: boolean;
}

export interface EnrolementDocument {
  face: 'RECTO' | 'VERSO' | 'SELFIE';
  libelle: string;
  requis: boolean;
}

export interface EnrolementOption {
  libelle: string;
  valeur: string;
}

export interface EnrolementChampForm {
  code: string;
  libelle: string;
  type: 'TEXT' | 'DATE' | 'PHONE' | 'CHOICE' | 'FILE' | string;
  requis: boolean;
  options: EnrolementOption[];
}

export interface EnrolementEcran {
  etape: string;
  formKey: string;
  titre: string;
  champs: EnrolementChampForm[];
}

/** Workflow et formulaires publiés du produit ENROLEMENT. */
export interface EnrolementWorkflow {
  workflow: string;
  ecrans: EnrolementEcran[];
  variantes: Record<string, Record<string, EnrolementEcran>>;
}

/** Formulaire d'ouverture publié par le produit catalogue pour un pays. */
export interface EnrolementParcours {
  code: string;
  nom: string;
  devise: string;
  maisons: string[];
  champs: EnrolementChamp[];
  documents: EnrolementDocument[];
}

interface DataSourceResult {
  code: string;
  origin: string;
  items: Array<{ id: string; label: string; value?: string | null }>;
  hasMore: boolean;
}

/** Utilisateur canal (payment-identity). */
export interface IdentityChannelUserDto {
  id: string;
  tenantId: string;
  username: string;
  partyId: string;
  audience: string;
  role: string;
  enabled: boolean;
}

/** Party Identity (titulaire des alias). */
export interface IdentityPartyDto {
  id: string;
  tenantId: string;
  code: string;
  kind: string;
  displayName: string;
  phone?: string | null;
  email?: string | null;
  externalRef?: string | null;
  active: boolean;
}

/** Alias de compte (payment-alias). */
export interface AccountAliasDto {
  id: string;
  tenantId: string;
  aliasCode: string;
  label: string;
  aliasType: string;
  externalRef: string;
  currency: string;
  ownerKind: 'PARTY' | 'ORG' | 'UNITE';
  ownerId: string;
  providerCode?: string | null;
  active: boolean;
  /** Compte choisi par le client quand aucun autre n'est précisé. */
  parDefaut?: boolean;
}

/** Action inbox « À faire » (identity party_action). */
export interface PartyActionDto {
  id: string;
  partyId: string;
  tenantId?: string | null;
  actionType: string;
  status: 'OPEN' | 'DONE' | 'DISMISSED' | 'EXPIRED';
  title: string;
  subtitle?: string | null;
  icon?: string | null;
  route?: string | null;
  priority: number;
  aggregateType?: string | null;
  aggregateId?: string | null;
  expiresAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface FidelitePalierDto {
  code: string;
  label: string;
  seuilPoints: number;
  pointsParMille: number;
  avantages?: string[] | null;
}

export interface FideliteProgrammeDto {
  id: string;
  nom: string;
  portee: 'TOUS' | 'PROFIL' | 'UNITE';
  uniteNom?: string | null;
  paliers?: FidelitePalierDto[] | null;
}

export interface FideliteSituationDto {
  programmeId: string;
  partyId: string;
  points: number;
  palier?: FidelitePalierDto | null;
  palierSuivant?: FidelitePalierDto | null;
  pointsPourSuivant: number;
}

export interface FideliteMouvementDto {
  id: string;
  points: number;
  motif: string;
  createdAt: string;
}

export interface FideliteRecompenseDto {
  code: string;
  titre: string;
  description: string;
  cout: number;
  icone: string;
  categorie: string;
}

export interface FideliteEchangeDto {
  code: string;
  titre: string;
  pointsRestants: number;
}

export interface FideliteParrainageDto {
  id: string;
  programmeId: string;
  code: string;
  statut: 'OUVERT' | 'UTILISE';
}

/** Offre résolue (payment-identity). */
export interface IdentityOfferDto {
  ownerKind: 'PARTY' | 'UNITE';
  ownerId: string;
  ownerCode?: string | null;
  date: string;
  profils: { id: string; code: string; libelle: string }[];
  services: { serviceCode: string; libelle?: string | null; active?: boolean | null }[];
  grilles: {
    produitCode: string;
    grilleCode: string;
    canalCode?: string | null;
    devise?: string | null;
  }[];
}

/**
 * Client unique Paiement 2 — les plugins ne créent pas leur propre HttpClient métier.
 * Appelle uniquement l'API Paiement 2 (jamais les connecteurs externes).
 */
@Injectable({ providedIn: 'root' })
export class Payment2ApiClient {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly idempotency = inject(IdempotencyService);

  private readonly gateway = environment.gatewayBaseUrl;
  private readonly api = environment.apiBaseUrl;
  private readonly identity = environment.identityBaseUrl;
  private readonly aliases = environment.aliasBaseUrl;
  private readonly content = environment.contentBaseUrl;
  private readonly divers = environment.diversBaseUrl;
  private readonly fidelite = environment.fideliteBaseUrl;

  /**
   * Contenu éditorial (payment-content) — slot ex. `home.promo`.
   * Textes déjà localisés côté serveur.
   */
  getContent(
    slot: string,
    locale = 'fr',
    opts?: { channel?: string; audience?: string }
  ): Observable<
    Array<{
      id: string;
      code: string;
      slot: string;
      eyebrow?: string;
      title: string;
      body?: string;
      cta?: string;
      route?: string;
      pluginId?: string;
      icon?: string;
      tone?: string;
      imageUrl?: string;
      imageAlt?: string;
      priority?: number;
    }>
  > {
    const q = new URLSearchParams({ slot, locale });
    if (opts?.channel) q.set('channel', opts.channel);
    if (opts?.audience) q.set('audience', opts.audience);
    return this.get(`${this.content}?${q.toString()}`);
  }

  /** Catalogue `categorie_depense` (payment-divers). Le code relie Budget et Insights. */
  listCategoriesDepense(): Observable<
    Array<{ code: string; label: string; icon: string; priority: number }>
  > {
    return this.get(`${this.divers}/categories-depense`);
  }

  /** Programmes visibles pour le client connecté (payment-fidelite). */
  listProgrammesFidelite(profils: string[] = []): Observable<FideliteProgrammeDto[]> {
    const q = new URLSearchParams();
    for (const profil of profils) {
      if (profil) q.append('profils', profil);
    }
    const query = q.toString();
    const suffix = query ? `?${query}` : '';
    return this.get(`${this.fidelite}/programmes${suffix}`);
  }

  adhererProgramme(programmeId: string): Observable<void> {
    return this.postEmpty(`${this.fidelite}/programmes/${programmeId}/adhesions`);
  }

  soldeFidelite(programmeId: string): Observable<FideliteSituationDto> {
    return this.get(`${this.fidelite}/programmes/${programmeId}/solde`);
  }

  mouvementsFidelite(programmeId: string): Observable<FideliteMouvementDto[]> {
    return this.get(`${this.fidelite}/programmes/${programmeId}/mouvements`);
  }

  recompensesFidelite(programmeId: string): Observable<FideliteRecompenseDto[]> {
    return this.get(`${this.fidelite}/programmes/${programmeId}/recompenses`);
  }

  echangerRecompense(programmeId: string, code: string): Observable<FideliteEchangeDto> {
    return this.post(
      `${this.fidelite}/programmes/${programmeId}/recompenses/${encodeURIComponent(code)}/echanger`,
      {}
    );
  }

  parrainer(programmeId: string): Observable<FideliteParrainageDto> {
    return this.post(`${this.fidelite}/programmes/${programmeId}/parrainages`, {});
  }

  accepterParrainage(code: string): Observable<FideliteParrainageDto> {
    return this.post(`${this.fidelite}/parrainages/${encodeURIComponent(code)}/accepter`, {});
  }

  /** Documents publiés d’une rubrique CMS (ex. `pharmacies-garde`). */
  getCollectionDocuments(
    collectionCode: string,
    locale = 'fr',
    opts?: {
      channel?: string;
      audience?: string;
      q?: string;
      onDuty?: boolean;
      duty?: string;
    }
  ): Observable<
    Array<{
      id: string;
      code: string;
      collectionCode?: string;
      title: string;
      summary?: string;
      body?: string;
      route?: string;
      icon?: string;
      imageUrl?: string;
      imageAlt?: string;
      priority?: number;
      attrs?: Record<string, unknown>;
    }>
  > {
    const q = new URLSearchParams({ locale });
    if (opts?.channel) q.set('channel', opts.channel);
    if (opts?.audience) q.set('audience', opts.audience);
    if (opts?.q) q.set('q', opts.q);
    if (opts?.onDuty != null) q.set('onDuty', String(opts.onDuty));
    if (opts?.duty) q.set('duty', opts.duty);
    return this.get(
      `${this.content}/collections/${encodeURIComponent(collectionCode)}/documents?${q}`
    );
  }

  getDocument(
    code: string,
    locale = 'fr',
    opts?: { channel?: string; audience?: string }
  ): Observable<{
    id: string;
    code: string;
    collectionCode?: string;
    title: string;
    summary?: string;
    body?: string;
    route?: string;
    icon?: string;
    imageUrl?: string;
    imageAlt?: string;
    priority?: number;
    attrs?: Record<string, unknown>;
  }> {
    const q = new URLSearchParams({ locale });
    if (opts?.channel) q.set('channel', opts.channel);
    if (opts?.audience) q.set('audience', opts.audience);
    return this.get(`${this.content}/documents/${encodeURIComponent(code)}?${q}`);
  }

  /** Config plugins distante (fallback local si API absente). */
  getMobileConfig(): Observable<MobileConfig> {
    return this.get<MobileConfig>(`${this.api}/mobile/config`).pipe(
      catchError(() =>
        of({
          plugins: [
            { id: 'transfer', enabled: true, version: '1.0.0', menu: { label: 'Transfert', icon: 'swap-horizontal', route: '/tabs/transfer' } },
            { id: 'bill-payment', enabled: true, version: '1.0.0', menu: { label: 'Factures', icon: 'receipt', route: '/tabs/bills' } },
            { id: 'cash-withdrawal', enabled: true, version: '1.0.0', menu: { label: 'Retrait', icon: 'cash', route: '/retrait' } },
            { id: 'wallet-bank', enabled: true, version: '1.0.0', menu: { label: 'Wallet banque', icon: 'swap-horizontal' } },
            { id: 'airtime', enabled: true, version: '1.0.0', menu: { label: 'Crédit', icon: 'phone-portrait' } },
            { id: 'qr', enabled: true, version: '1.0.0', menu: { label: 'QR', icon: 'qr-code' } },
            { id: 'card', enabled: true, version: '1.0.0', menu: { label: 'Carte', icon: 'card' } },
            { id: 'cheque', enabled: true, version: '1.0.0', menu: { label: 'Chéquier', icon: 'document-text' } },
            { id: 'savings', enabled: true, version: '1.0.0', menu: { label: 'Épargne', icon: 'leaf' } },
            { id: 'tontine', enabled: true, version: '1.0.0', menu: { label: 'Tontine', icon: 'people' } },
            { id: 'coffre', enabled: true, version: '1.0.0', menu: { label: 'Coffre', icon: 'lock-closed' } },
            { id: 'budget', enabled: true, version: '1.0.0', menu: { label: 'Budget', icon: 'pie-chart' } },
            { id: 'beneficiaires', enabled: true, version: '1.0.0', menu: { label: 'Mes bénéficiaires', icon: 'people' } },
            { id: 'paiements-programmes', enabled: true, version: '1.0.0', menu: { label: 'Paiements programmés', icon: 'calendar' } },
            { id: 'fidelite', enabled: true, version: '1.0.0', menu: { label: 'Fidélité', icon: 'ribbon' } },
            { id: 'parrainage', enabled: true, version: '1.0.0', menu: { label: 'Parrainage', icon: 'gift' } },
            { id: 'marketplace', enabled: true, version: '1.0.0', menu: { label: 'Marketplace', icon: 'bag-handle' } },
            { id: 'demande-argent', enabled: true, version: '1.0.0', menu: { label: 'Demander de l’argent', icon: 'cash' } },
            { id: 'split', enabled: true, version: '1.0.0', menu: { label: 'Partage de frais', icon: 'people' } },
            { id: 'insights', enabled: true, version: '1.0.0', menu: { label: 'Insights', icon: 'analytics' } },
            { id: 'carte-controles', enabled: true, version: '1.0.0', menu: { label: 'Contrôles carte', icon: 'card' } },
            { id: 'marchand', enabled: true, version: '1.0.0', menu: { label: 'Espace marchand', icon: 'storefront' } },
            { id: 'scolarite', enabled: true, version: '1.0.0', menu: { label: 'Frais scolaires', icon: 'school' } },
            { id: 'cotisations', enabled: true, version: '1.0.0', menu: { label: 'Cotisations', icon: 'people-circle' } },
            { id: 'diaspora', enabled: true, version: '1.0.0', menu: { label: 'Recevoir un envoi', icon: 'airplane' } },
            { id: 'abonnements', enabled: true, version: '1.0.0', menu: { label: 'Abonnements', icon: 'repeat' } },
            { id: 'epargne-challenge', enabled: true, version: '1.0.0', menu: { label: 'Défi épargne', icon: 'flag' } },
            { id: 'alertes', enabled: true, version: '1.0.0', menu: { label: 'Alertes', icon: 'notifications' } },
            { id: 'support', enabled: true, version: '1.0.0', menu: { label: 'Aide & support', icon: 'chatbubbles' } },
            { id: 'releves', enabled: true, version: '1.0.0', menu: { label: 'Relevés', icon: 'document-text' } },
            { id: 'rib', enabled: true, version: '1.0.0', menu: { label: 'RIB & IBAN', icon: 'qr-code' } },
            { id: 'decouvert', enabled: true, version: '1.0.0', menu: { label: 'Découvert', icon: 'speedometer' } },
            { id: 'livret', enabled: true, version: '1.0.0', menu: { label: 'Livret', icon: 'trending-up' } },
            { id: 'chequier-num', enabled: true, version: '1.0.0', menu: { label: 'Chéquier numérique', icon: 'create' } },
            { id: 'multi-cartes', enabled: true, version: '1.0.0', menu: { label: 'Mes cartes', icon: 'card' } },
            { id: 'validation-3ds', enabled: true, version: '1.0.0', menu: { label: 'Validation 3DS', icon: 'shield-checkmark' } },
            { id: 'wallet-pay', enabled: true, version: '1.0.0', menu: { label: 'Paiement mobile', icon: 'phone-portrait' } },
            { id: 'plafonds-carte', enabled: true, version: '1.0.0', menu: { label: 'Plafonds carte', icon: 'options' } },
            { id: 'credit-perso', enabled: true, version: '1.0.0', menu: { label: 'Crédit personnel', icon: 'cash' } },
            { id: 'credit-immo', enabled: true, version: '1.0.0', menu: { label: 'Crédit immobilier', icon: 'home' } },
            { id: 'micro-credit', enabled: true, version: '1.0.0', menu: { label: 'Micro-crédit', icon: 'pulse' } },
            { id: 'placements', enabled: true, version: '1.0.0', menu: { label: 'Placements', icon: 'pie-chart' } },
            { id: 'kyc', enabled: true, version: '1.0.0', menu: { label: 'Dossier KYC', icon: 'id-card' } },
            { id: 'rdv-agence', enabled: true, version: '1.0.0', menu: { label: 'RDV agence', icon: 'calendar' } },
            { id: 'reclamations', enabled: true, version: '1.0.0', menu: { label: 'Réclamations', icon: 'alert-circle' } },
            { id: 'securite-compte', enabled: true, version: '1.0.0', menu: { label: 'Sécurité', icon: 'lock-closed' } },
            { id: 'agences-gab', enabled: true, version: '1.0.0', menu: { label: 'Agences & GAB', icon: 'location' } },
            { id: 'pharmacies-garde', enabled: true, version: '1.0.0', menu: { label: 'Pharmacies de garde', icon: 'medkit' } },
            { id: 'depot-mobile', enabled: true, version: '1.0.0', menu: { label: 'Dépôt mobile', icon: 'download' } },
            { id: 'retrait-code', enabled: true, version: '1.0.0', menu: { label: 'Retrait sans carte', icon: 'keypad' } },
            { id: 'promo', enabled: true, version: '1.0.0', menu: { label: 'Publicité', icon: 'megaphone' } },
            { id: 'account', enabled: true, version: '1.0.0', menu: { label: 'Compte', icon: 'person' } },
            { id: 'auth', enabled: true, version: '1.0.0', menu: { label: 'Auth', icon: 'lock-closed' } },
            { id: 'history', enabled: true, version: '1.0.0', menu: { label: 'Historique', icon: 'receipt' } },
            { id: 'insurance', enabled: true, version: '1.0.0', menu: { label: 'Assurance', icon: 'shield-checkmark' } }
          ]
        })
      )
    );
  }

  /**
   * Parcours produit catalogue. Pas de repli mock : erreur si l’API échoue.
   */
  getJourney(productCode: string, journeyCode?: string): Observable<ProductJourney> {
    const q = journeyCode ? `?journeyCode=${encodeURIComponent(journeyCode)}` : '';
    return this.get<ProductJourney>(`${this.api}/products/${encodeURIComponent(productCode)}/journey${q}`);
  }

  /**
   * Produits publiés du catalogue — `GET /admin/catalog-services/published`.
   * Le préfixe `admin` est celui de payment-2, mais la route est ouverte à tout
   * appelant authentifié : c'est le seul listing produit disponible.
   */
  listPublishedProducts(): Observable<CatalogProduct[]> {
    return this.get<CatalogProduct[]>(`${this.api}/admin/catalog-services/published`).pipe(
      catchError(() => of([] as CatalogProduct[]))
    );
  }

  /** Casting de la version publiée — porte le `journeyCode` réel du produit. */
  getProductCasting(productCode: string): Observable<CatalogProductCasting | null> {
    return this.get<CatalogProductCasting>(
      `${this.api}/admin/catalog-services/published/${encodeURIComponent(productCode)}/casting`
    ).pipe(catchError(() => of(null)));
  }

  /** Catalogue facturiers — Product Gateway (page filtrable). */
  listBillers(params?: {
    category?: string;
    q?: string;
    page?: number;
    size?: number;
  }): Observable<GatewayBillerPage> {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.q) qs.set('q', params.q);
    qs.set('page', String(params?.page ?? 0));
    qs.set('size', String(params?.size ?? 30));
    const query = qs.toString();
    return this.get<GatewayBillerPage>(`${this.gateway}/billers?${query}`).pipe(
      catchError(() =>
        of({ items: [], page: 0, size: params?.size ?? 30, total: 0, hasMore: false })
      )
    );
  }

  listBillerCategories(): Observable<GatewayBillerCategory[]> {
    return this.get<GatewayBillerCategory[]>(`${this.gateway}/biller-categories`).pipe(
      catchError(() => of([]))
    );
  } 

  /**
   * Catalogue produit matérialisé (displayKind + items).
   * Fallback vide si API absente — le plugin peut recomposer localement.
   */
  getProductCatalog(
    productCode: string,
    params?: {
      channel?: string;
      category?: string;
      q?: string;
      page?: number;
      size?: number;
      hydrate?: boolean;
    }
  ): Observable<GatewayCatalogLayout> {
    const qs = new URLSearchParams();
    qs.set('channel', params?.channel ?? 'MOBILE');
    if (params?.category) qs.set('category', params.category);
    if (params?.q) qs.set('q', params.q);
    qs.set('page', String(params?.page ?? 0));
    qs.set('size', String(params?.size ?? 30));
    if (params?.hydrate === false) qs.set('hydrate', 'false');
    return this.get<GatewayCatalogLayout>(
      `${this.gateway}/products/${encodeURIComponent(productCode)}/catalog?${qs}`
    ).pipe(
      catchError(() =>
        of({
          version: 0,
          productCode,
          journeyCode: null,
          channel: params?.channel ?? 'MOBILE',
          sections: []
        })
      )
    );
  }

  listBillerProducts(billerKey: string): Observable<GatewayBillerProduct[]> {
    return this.get<GatewayBillerProduct[]>(
      `${this.gateway}/billers/${encodeURIComponent(billerKey)}/products`
    ).pipe(catchError(() => of([])));
  }

  /**
   * Résolution source Formio / catalogue — contrat multi-clients.
   * GET /gateway/data-sources/{code}?origin=&…paramsFrom
   */
  resolveDataSource(
    code: string,
    query: Record<string, string> = {}
  ): Observable<DataSourceResult> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v != null && String(v).trim() !== '') qs.set(k, String(v).trim());
    }
    const q = qs.toString();
    return this.get<DataSourceResult>(`${this.gateway}/data-sources/${encodeURIComponent(code.trim())}${q ? `?${q}` : ''}`).pipe(
      catchError(() => of({ code, origin: query['origin'] || 'LOCAL', items: [], hasMore: false }))
    );
  }

  /** Démarre BILL_PAYMENT via gateway (écran dynamique). */
  startBillPayment(body: StartBillPaymentRequest): Observable<IntegrationScreen> {
    const payload = {
      ...body,
      currency: body.currency || 'XOF',
      channel: body.channel || 'MOBILE',
      accessChannel: body.accessChannel || 'MOBILE',
      idempotencyKey: body.idempotencyKey || this.idempotency.keyFor(crypto.randomUUID())
    };
    return this.post<IntegrationScreen>(`${this.gateway}/bill-payment`, payload);
  }

  /**
   * Démarre n'importe quel produit catalogue — `POST /gateway/products/{code}`.
   *
   * Côté payment-2 les alias par produit (`/account-transfer`, `/rtgs`…) ne font
   * que déléguer ici : passer par le chemin générique évite de figer un code
   * produit dans une URL du client.
   */
  startProduct(
    productCode: string,
    body: StartProductRequest = {}
  ): Observable<IntegrationScreen> {
    const payload = {
      ...body,
      currency: body.currency || 'XOF',
      channel: body.channel || 'MOBILE',
      accessChannel: body.accessChannel || 'MOBILE',
      idempotencyKey: body.idempotencyKey || this.idempotency.keyFor(crypto.randomUUID())
    };
    return this.post<IntegrationScreen>(
      `${this.gateway}/products/${encodeURIComponent(productCode)}`,
      payload
    );
  }

  /** Destinations de transfert (rails émetteurs / récepteurs + bornes de montant). */
  listTransferDestinations(): Observable<GatewayTransferDestination[]> {
    return this.get<GatewayTransferDestination[]>(`${this.gateway}/transfer-destinations`).pipe(
      catchError(() => of([] as GatewayTransferDestination[]))
    );
  }

  /** Carnet de bénéficiaires (transfert). */
  listTransferBeneficiaries(): Observable<Record<string, unknown>[]> {
    return this.get<Record<string, unknown>[]>(`${this.api}/transfer-beneficiaries`).pipe(
      catchError(() => of([]))
    );
  }

  createTransferBeneficiary(body: {
    label: string;
    phone?: string;
    accountNumber?: string;
    agencyCode?: string;
    destinationProvider: string;
    icon?: string;
  }): Observable<Record<string, unknown>> {
    return this.post<Record<string, unknown>>(`${this.api}/transfer-beneficiaries`, body);
  }

  getTransferBeneficiary(id: string): Observable<Record<string, unknown>> {
    return this.get<Record<string, unknown>>(
      `${this.api}/transfer-beneficiaries/${encodeURIComponent(id)}`
    );
  }

  updateTransferBeneficiary(
    id: string,
    body: {
      label: string;
      phone?: string;
      accountNumber?: string;
      agencyCode?: string;
      destinationProvider: string;
      icon?: string;
    }
  ): Observable<Record<string, unknown>> {
    return this.put<Record<string, unknown>>(
      `${this.api}/transfer-beneficiaries/${encodeURIComponent(id)}`,
      body
    );
  }

  deleteTransferBeneficiary(id: string): Observable<void> {
    return this.del<void>(
      `${this.api}/transfer-beneficiaries/${encodeURIComponent(id)}`
    );
  }

  listScheduledPayments(): Observable<Record<string, unknown>[]> {
    return this.get<Record<string, unknown>[]>(`${this.api}/scheduled-payments`);
  }

  getScheduledPayment(id: string): Observable<Record<string, unknown>> {
    return this.get<Record<string, unknown>>(
      `${this.api}/scheduled-payments/${encodeURIComponent(id)}`
    );
  }

  createScheduledPayment(body: Record<string, unknown>): Observable<Record<string, unknown>> {
    return this.post<Record<string, unknown>>(`${this.api}/scheduled-payments`, body);
  }

  pauseScheduledPayment(id: string): Observable<Record<string, unknown>> {
    return this.post<Record<string, unknown>>(
      `${this.api}/scheduled-payments/${encodeURIComponent(id)}/pause`,
      {}
    );
  }

  resumeScheduledPayment(id: string): Observable<Record<string, unknown>> {
    return this.post<Record<string, unknown>>(
      `${this.api}/scheduled-payments/${encodeURIComponent(id)}/resume`,
      {}
    );
  }

  deleteScheduledPayment(id: string): Observable<void> {
    return this.del<void>(
      `${this.api}/scheduled-payments/${encodeURIComponent(id)}`
    );
  }

  getGatewayPayment(paymentId: string): Observable<IntegrationScreen> {
    return this.get<IntegrationScreen>(
      `${this.gateway}/payments/${encodeURIComponent(paymentId)}`
    );
  }

  submitGatewayAction(
    paymentId: string,
    action: string,
    data: Record<string, unknown> = {}
  ): Observable<IntegrationScreen> {
    return this.post<IntegrationScreen>(
      `${this.gateway}/payments/${encodeURIComponent(paymentId)}/actions`,
      { action, data }
    );
  }

  /** Historique gateway — `payment_transaction` (scopé côté serveur sur l'utilisateur JWT). */
  listTransactions(params?: {
    customerReference?: string;
    /** Username initiateur — redondant pour CUSTOMER (forcé serveur), utile pour admin. */
    initiatedBy?: string;
    status?: string;
    serviceType?: string;
    product?: string;
    provider?: string;
    q?: string;
    page?: number;
    size?: number;
  }): Observable<GatewayTransactionPage> {
    const qs = new URLSearchParams();
    qs.set('page', String(params?.page ?? 0));
    qs.set('size', String(params?.size ?? 50));
    if (params?.customerReference) qs.set('customerReference', params.customerReference);
    if (params?.initiatedBy) qs.set('initiatedBy', params.initiatedBy);
    if (params?.status) qs.set('status', params.status);
    if (params?.serviceType) qs.set('serviceType', params.serviceType);
    if (params?.product) qs.set('product', params.product);
    if (params?.provider) qs.set('provider', params.provider);
    if (params?.q) qs.set('q', params.q);
    return this.get<GatewayTransactionPage>(`${this.gateway}/transactions?${qs.toString()}`);
  }

  /**
   * Circuit d'approbation d'un paiement — `GET /api/v1/approvals/by-payment/{paymentId}`.
   * Hors gateway : l'endpoint vit sur l'API v1. Renvoie `null` si le paiement n'a
   * aucune instance d'approbation (404 `APPROVAL_NOT_FOUND`).
   */
  getApprovalDetail(paymentId: string): Observable<ApprovalDetail | null> {
    return this.get<ApprovalDetail>(
      `${this.api}/approvals/by-payment/${encodeURIComponent(paymentId)}`
    ).pipe(catchError((err: { status?: number }) => (err?.status === 404 ? of(null) : throwError(() => err))));
  }

  /** Inbox « À faire » — actions ouvertes, portées par payment-identity. */
  listPartyActions(partyId: string): Observable<PartyActionDto[]> {
    return this.get<PartyActionDto[]>(
      `${this.identity}/parties/${encodeURIComponent(partyId)}/actions`
    ).pipe(catchError(() => of([])));
  }

  dismissPartyAction(partyId: string, actionId: string): Observable<PartyActionDto | null> {
    return this.post<PartyActionDto>(
      `${this.identity}/parties/${encodeURIComponent(partyId)}/actions/${encodeURIComponent(actionId)}/dismiss`,
      {}
    ).pipe(catchError(() => of(null)));
  }

  /** Utilisateur canal Identity par username Keycloak. */
  getIdentityUserByUsername(username: string): Observable<IdentityChannelUserDto | null> {
    return this.get<IdentityChannelUserDto>(
      `${this.identity}/users/by-username/${encodeURIComponent(username)}`
    ).pipe(
      catchError((err: { status?: number }) => {
        if (err?.status === 404) return of(null);
        return throwError(() => err);
      })
    );
  }

  /** Party Identity (téléphone / libellé pour préremplir le débit). */
  enrolementOperateurs(famille: string, pays?: string): Observable<EnrolementOperateur[]> {
    const paysQuery = pays ? `&pays=${encodeURIComponent(pays)}` : '';
    return this.get(`${this.identity}/enrolement/operateurs?famille=${encodeURIComponent(famille)}${paysQuery}`);
  }

  enrolementIndicatifs(): Observable<EnrolementIndicatif[]> {
    return this.get(`${this.identity}/enrolement/indicatifs`);
  }

  enrolementInfos(codeFse: string, indicatif: string, telephone: string, pays: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/infos`, { codeFse, indicatif, telephone, pays });
  }

  enrolementPortefeuille(numero: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/portefeuille`, { numero });
  }

  enrolementCompte(numero: string, maison?: string, codeFse?: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/compte`, { numero, maison, codeFse });
  }

  enrolementTelephone(numero: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/telephone`, { numero });
  }

  enrolementCode(id: string, code: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/code`, { code });
  }

  enrolementWorkflow(): Observable<EnrolementWorkflow> {
    return this.get(`${this.identity}/enrolement/workflow`);
  }

  enrolementProduit(): Observable<EnrolementParcours[]> {
    return this.get(`${this.identity}/enrolement/produit`);
  }

  enrolementParcours(pays: string): Observable<EnrolementParcours> {
    return this.get(`${this.identity}/enrolement/produit/${encodeURIComponent(pays)}`);
  }

  enrolementSuite(id: string, choix: 'CREATION' | 'IDENTIFICATION'): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/suite`, { choix });
  }

  enrolementDossier(
    id: string,
    body: { pays: string; nom?: string; prenom?: string; dateNaissance?: string; champs?: Record<string, string> }
  ): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/dossier`, body);
  }

  enrolementAdresse(id: string, champs: Record<string, string>): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/adresse`, champs);
  }

  enrolementProposer(id: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/proposer`, {});
  }

  enrolementPieces(id: string, typeDocument: string): Observable<EnrolementDocument[]> {
    const q = new URLSearchParams({ typeDocument });
    return this.get(`${this.identity}/enrolement/${id}/pieces?${q}`);
  }

  enrolementPiece(
    id: string,
    face: 'RECTO' | 'VERSO' | 'SELFIE',
    type: string,
    contenu: string,
    typeDocument: string
  ): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/piece`, { face, type, contenu, typeDocument });
  }

  enrolementOuvrir(id: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/ouvrir`, {});
  }

  enrolementEnregistrer(id: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/enregistrer`, {});
  }

  enrolementTerminer(id: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/terminer`, {});
  }

  enrolementConnexion(id: string, motDePasse: string): Observable<EnrolementVue> {
    return this.post(`${this.identity}/enrolement/${id}/connexion`, { motDePasse });
  }

  listerAppareils(): Observable<AppareilVue[]> {
    return this.get<AppareilVue[]>(`${this.identity}/me/appareils`);
  }

  revoquerAppareil(id: string, oubli = false): Observable<void> {
    return new Observable<void>((subscriber) => {
      this.authHeaders().then((headers) => {
        this.http
          .post(`${this.identity}/me/appareils/${id}/revoquer`, { oubli }, { headers, responseType: 'text' })
          .subscribe({
            next: () => {
              subscriber.next();
              subscriber.complete();
            },
            error: (error) => subscriber.error(error)
          });
      });
    });
  }

  getIdentityParty(partyId: string): Observable<IdentityPartyDto | null> {
    return this.get<IdentityPartyDto>(
      `${this.identity}/parties/${encodeURIComponent(partyId)}`
    ).pipe(
      catchError((err: { status?: number }) => {
        if (err?.status === 404) return of(null);
        return throwError(() => err);
      })
    );
  }

  /** Marque cet alias comme compte par défaut du client connecté. */
  definirAliasDefaut(id: string): Observable<AccountAliasDto> {
    return this.post<AccountAliasDto>(`${this.aliases}/${encodeURIComponent(id)}/defaut`, {});
  }

  listPartyAliases(partyId: string, tenantId = 'CORIS_DEMO'): Observable<AccountAliasDto[]> {
    const q = new URLSearchParams({
      tenantId,
      ownerKind: 'PARTY',
      ownerId: partyId
    });
    return this.get<AccountAliasDto[]>(`${this.aliases}?${q}`);
  }

  /** Solde réel d'un compte, via CONSULTATIONSOLDE sur le gateway. */
  getAccountBalance(
    numeroCompte: string,
    providerCode: string
  ): Observable<{ success: boolean; solde: number | string | null }> {
    const q = new URLSearchParams({ numeroCompte, providerCode });
    return this.get(`${this.gateway}/account-balance?${q.toString()}`);
  }

  /** Offre résolue (services + grilles) pour un utilisateur canal. */
  getUserOffer(userId: string): Observable<IdentityOfferDto | null> {
    return this.get<IdentityOfferDto>(`${this.identity}/users/${encodeURIComponent(userId)}/offer`).pipe(
      catchError(() => of(null))
    );
  }

  createAlias(body: {
    tenantId?: string;
    aliasCode: string;
    label: string;
    aliasType: string;
    externalRef: string;
    currency?: string;
    ownerKind: 'PARTY' | 'ORG' | 'UNITE';
    ownerId: string;
    providerCode?: string;
  }): Observable<AccountAliasDto> {
    return this.post<AccountAliasDto>(this.aliases, {
      tenantId: body.tenantId ?? 'CORIS_DEMO',
      ...body
    });
  }

  private async authHeaders(extra?: Record<string, string>): Promise<HttpHeaders> {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Access-Channel': 'MOBILE',
      // Libellés catalogue / historique résolus serveur (GatewayI18nService).
      'Accept-Language': this.i18n.locale()
    });
    const token = await this.auth.getAccessToken();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    if (extra) {
      for (const [k, v] of Object.entries(extra)) {
        headers = headers.set(k, v);
      }
    }
    return headers;
  }

  private get<T>(url: string): Observable<T> {
    return new Observable<T>((subscriber) => {
      this.authHeaders().then((headers) => {
        this.http.get<T>(url, { headers }).subscribe(subscriber);
      });
    });
  }

  private postEmpty(url: string): Observable<void> {
    return new Observable<void>((subscriber) => {
      this.authHeaders().then((headers) => {
        this.http.post(url, {}, { headers, responseType: 'text' }).subscribe({
          next: () => {
            subscriber.next();
            subscriber.complete();
          },
          error: (error) => subscriber.error(error)
        });
      });
    });
  }

  private post<T>(url: string, body: unknown, extraHeaders?: Record<string, string>): Observable<T> {
    return new Observable<T>((subscriber) => {
      this.authHeaders(extraHeaders).then((headers) => {
        this.http.post<T>(url, body, { headers }).subscribe(subscriber);
      });
    });
  }

  private put<T>(url: string, body: unknown, extraHeaders?: Record<string, string>): Observable<T> {
    return new Observable<T>((subscriber) => {
      this.authHeaders(extraHeaders).then((headers) => {
        this.http.put<T>(url, body, { headers }).subscribe(subscriber);
      });
    });
  }

  private del<T>(url: string, extraHeaders?: Record<string, string>): Observable<T> {
    return new Observable<T>((subscriber) => {
      this.authHeaders(extraHeaders).then((headers) => {
        this.http.delete<T>(url, { headers }).subscribe(subscriber);
      });
    });
  }
}
