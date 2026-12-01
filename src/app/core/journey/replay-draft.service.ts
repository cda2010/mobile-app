import { Injectable } from '@angular/core';

/**
 * Broche un brouillon de rejeu entre l'historique et l'écran produit.
 *
 * Les queryParams ne suffisent pas pour tous les champs d'un parcours multi-étapes :
 * on dépose ici le contexte sanitizé de la transaction d'origine, puis le produit
 * le consomme une fois (préremplissage session + démarrage).
 */
export interface ReplayDraft {
  /** Code produit catalogue (ex. ACCOUNT_TRANSFER). */
  productCode: string;
  /** Réponses / champs métier à réinjecter. */
  answers: Record<string, unknown>;
  /** Paiement d'origine (diagnostic / logs). */
  sourcePaymentId?: string;
}

@Injectable({ providedIn: 'root' })
export class ReplayDraftService {
  private pending: ReplayDraft | null = null;

  /** Dépose un brouillon juste avant la navigation vers le produit. */
  set(draft: ReplayDraft): void {
    const answers = { ...draft.answers };
    this.pending = {
      productCode: (draft.productCode || '').trim().toUpperCase(),
      answers,
      sourcePaymentId: draft.sourcePaymentId
    };
  }

  /**
   * Lit et retire le brouillon si son produit correspond à l'un des codes
   * (id capability + aliases). Sans match, le brouillon reste en place.
   */
  consume(...productCodes: string[]): ReplayDraft | null {
    if (!this.pending || !this.matches(this.pending.productCode, productCodes)) {
      return null;
    }
    const draft = this.pending;
    this.pending = null;
    return draft;
  }

  /** Aperçu sans consommer — utile avant un auto-start. */
  peek(...productCodes: string[]): ReplayDraft | null {
    if (!this.pending || !this.matches(this.pending.productCode, productCodes)) {
      return null;
    }
    return this.pending;
  }

  private matches(code: string, candidates: string[]): boolean {
    const wanted = new Set(
      candidates.map((c) => (c || '').trim().toUpperCase()).filter(Boolean)
    );
    return wanted.has((code || '').trim().toUpperCase());
  }

  clear(): void {
    this.pending = null;
  }
}
