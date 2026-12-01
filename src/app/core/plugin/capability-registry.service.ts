import { Injectable, signal } from '@angular/core';
import type { PluginCapability } from '@coris/plugin-sdk';

/** Capability déclarée, augmentée du plugin qui la porte. */
export interface RegisteredCapability extends PluginCapability {
  pluginId: string;
}

/** Puce de filtre d'historique demandée par un plugin. */
export interface CapabilityHistoryFilter {
  pluginId: string;
  productCode: string;
  label: string;
}

/** Action proposée dans la liste des comptes par un plugin. */
export interface CapabilityAccountAction {
  pluginId: string;
  productCode: string;
  label: string;
  icon: string;
  route: string;
  order: number;
}

/**
 * Index des produits payment-2 servis par les plugins chargés.
 *
 * Sans lui, le core doit deviner quel écran joue un code produit — c'est ce que
 * faisaient les tests en dur sur `ACCOUNT_TRANSFER` ou `BILL_PAYMENT`. Chaque
 * plugin déclare ses produits via `capabilities()`, et le core ne manipule plus
 * qu'un code opaque.
 */
@Injectable({ providedIn: 'root' })
export class CapabilityRegistryService {
  /** Indexé par code produit **et** par alias : plusieurs clés, une entrée. */
  private readonly byCode = new Map<string, RegisteredCapability>();

  readonly all = signal<RegisteredCapability[]>([]);

  /** Appelé au bootstrap, pour chaque plugin retenu. */
  register(pluginId: string, capabilities: PluginCapability[]): void {
    for (const capability of capabilities) {
      const entry: RegisteredCapability = { ...capability, pluginId };
      for (const code of [capability.id, ...(capability.aliases ?? [])]) {
        const key = normalize(code);
        // Premier plugin chargé gagne : l'ordre d'enregistrement fait autorité.
        if (key && !this.byCode.has(key)) {
          this.byCode.set(key, entry);
        }
      }
    }
    this.all.set([...new Set(this.byCode.values())]);
  }

  resolve(productCode?: string | null): RegisteredCapability | undefined {
    return this.byCode.get(normalize(productCode));
  }

  /** Filtres d'historique demandés par les plugins chargés. */
  historyFilters(): CapabilityHistoryFilter[] {
    const filters: CapabilityHistoryFilter[] = [];
    for (const capability of this.all()) {
      const label = capability.historyFilter?.label?.trim();
      if (label) {
        filters.push({ pluginId: capability.pluginId, productCode: capability.id, label });
      }
    }
    return filters;
  }

  /**
   * Actions à proposer dans la liste des comptes, dans l'ordre demandé.
   *
   * Une capability sans route est ignorée : le shell n'aurait nulle part où
   * envoyer le client.
   */
  accountActions(): CapabilityAccountAction[] {
    const actions: CapabilityAccountAction[] = [];
    for (const capability of this.all()) {
      const label = capability.accountAction?.label?.trim();
      const route = capability.route?.trim();
      if (label && route) {
        actions.push({
          pluginId: capability.pluginId,
          productCode: capability.id,
          label,
          icon: capability.accountAction?.icon || 'add-outline',
          route,
          order: capability.accountAction?.order ?? 0
        });
      }
    }
    return actions.sort((a, b) => a.order - b.order);
  }

  /** Un rebootstrap (changement de droits, relogin) repart d'un index vide. */
  reset(): void {
    this.byCode.clear();
    this.all.set([]);
  }
}

function normalize(code?: string | null): string {
  return (code || '').trim().toUpperCase();
}
