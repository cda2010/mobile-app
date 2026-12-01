import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../api/payment2-api.client';
import type {
  CatalogProduct,
  JourneyStep,
  ProductJourney
} from '../../shared/models/payment.models';

/** Identité d'un produit telle que payment-2 la publie. */
export interface ResolvedProduct {
  code: string;
  /** Vide si le catalogue répond sans libellé — l'appelant garde son repli. */
  name: string;
  description?: string;
  journeyCode: string;
  version: number;
  /** Rails que le produit accepte comme émetteurs, tels que déclarés au casting. */
  sourceRails: string[];
  /** Rails que le produit accepte en réception. */
  destinationRails: string[];
  /** Rail émetteur marqué par défaut au casting, s'il y en a un. */
  defaultSourceRail?: string;
  /** Rails PAYER (CHECKOUT / facture) — moyens de paiement acceptés. */
  payerRails: string[];
  /** Rail PAYER marqué par défaut au casting. */
  defaultPayerRail?: string;
}

/**
 * Résout un produit du catalogue payment-2.
 *
 * Un plugin produit ne décrit plus le produit qu'il sert : il en donne le code et
 * lit ici le nom, la description et le `journeyCode` publiés. Seules les étapes
 * d'affichage lui restent — les écrans métier, eux, viennent du gateway.
 */
@Injectable({ providedIn: 'root' })
export class ProductCatalogService {
  private readonly api = inject(Payment2ApiClient);

  /** Le catalogue ne bouge pas entre deux écrans : une résolution par session. */
  private readonly cache = new Map<string, Promise<ResolvedProduct | null>>();

  /** Partagé par toutes les résolutions : un seul listing pour l'app. */
  private published: Promise<CatalogProduct[]> | null = null;

  async resolve(productCode: string): Promise<ResolvedProduct | null> {
    const code = productCode.trim().toUpperCase();
    let pending = this.cache.get(code);
    if (!pending) {
      pending = this.fetch(code);
      this.cache.set(code, pending);
    }
    const resolved = await pending;
    if (!resolved) {
      // Catalogue injoignable : ne pas figer l'échec pour toute la session.
      this.cache.delete(code);
      this.published = null;
    }
    return resolved;
  }

  /**
   * Parcours d'affichage d'un produit : `steps` décrit les écrans que le plugin
   * sait rendre, le reste vient du catalogue. `fallbackName` — le libellé que le
   * plugin porte — ne sert que si le catalogue ne répond pas.
   */
  async journey(
    productCode: string,
    steps: JourneyStep[],
    fallbackName: string
  ): Promise<ProductJourney> {
    const product = await this.resolve(productCode);
    return {
      productCode: product?.code || productCode,
      name: product?.name || fallbackName,
      journeyCode: product?.journeyCode || productCode,
      version: product?.version ?? 1,
      steps
    };
  }

  /**
   * Rail émetteur retenu pour un produit : celui souhaité s'il figure au
   * casting, sinon celui que le casting marque par défaut. Sans casting
   * joignable, le souhait est respecté — c'est le backend qui tranchera.
   */
  async resolveSourceRail(productCode: string, wanted?: string | null): Promise<string | undefined> {
    const product = await this.resolve(productCode);
    const rails = product?.sourceRails ?? [];
    const asked = (wanted || '').trim().toUpperCase();
    if (asked && (!rails.length || rails.includes(asked))) {
      return asked;
    }
    return product?.defaultSourceRail ?? rails[0];
  }

  private async fetch(code: string): Promise<ResolvedProduct | null> {
    if (!this.published) {
      this.published = firstValueFrom(this.api.listPublishedProducts());
    }
    const [products, casting] = await Promise.all([
      this.published,
      firstValueFrom(this.api.getProductCasting(code))
    ]);
    const product = products.find((p) => (p.code || '').trim().toUpperCase() === code);
    if (!product && !casting) {
      return null;
    }

    const version = Number.parseFloat(casting?.version || product?.currentVersion || '');
    const sources = (casting?.participants || []).filter(
      (p) => String(p?.role || '').toUpperCase() === 'SOURCE' && !!p?.providerCode
    );
    const destinations = (casting?.participants || []).filter(
      (p) => String(p?.role || '').toUpperCase() === 'DESTINATION' && !!p?.providerCode
    );
    const payers = (casting?.participants || []).filter(
      (p) => String(p?.role || '').toUpperCase() === 'PAYER' && !!p?.providerCode
    );
    return {
      code: product?.code || casting?.productCode || code,
      name: (product?.name || '').trim(),
      description: (product?.description || '').trim() || undefined,
      // Sans casting, le code produit fait office de `journeyCode` : c'est ce que
      // payment-2 accepte en entrée, et le gateway renvoie le vrai dans `meta`.
      journeyCode: (casting?.journeyCode || '').trim() || code,
      version: Number.isFinite(version) ? version : 1,
      sourceRails: sources.map((p) => String(p.providerCode).trim().toUpperCase()),
      destinationRails: destinations.map((p) => String(p.providerCode).trim().toUpperCase()),
      defaultSourceRail: sources.find((p) => p.default)?.providerCode?.trim().toUpperCase(),
      payerRails: payers.map((p) => String(p.providerCode).trim().toUpperCase()),
      defaultPayerRail: payers.find((p) => p.default)?.providerCode?.trim().toUpperCase()
    };
  }
}
