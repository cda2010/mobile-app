import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CapabilityRegistryService } from './capability-registry.service';
import { PluginManagerService } from './plugin-manager.service';
import {
  targetFromCapability,
  type LaunchTarget
} from './plugin-launcher.targets';

export type { LaunchTarget } from './plugin-launcher.targets';
export { targetFromCapability } from './plugin-launcher.targets';

/**
 * Ouvre l'écran d'un plugin sans que l'appelant connaisse sa route.
 *
 * Le shell et les autres plugins ne doivent plus écrire `/tabs/transfer` ou
 * `/link-account` : ils passent un code produit (`LINK`, `ACCOUNT_TRANSFER`)
 * ou un id de plugin, et ce service consulte le registre de capabilities.
 */
@Injectable({ providedIn: 'root' })
export class PluginLauncherService {
  private readonly router = inject(Router);
  private readonly capabilities = inject(CapabilityRegistryService);
  private readonly plugins = inject(PluginManagerService);

  /**
   * Ouvre le plugin qui sert ce produit catalogue.
   * @returns false si aucun plugin chargé ne déclare de route pour ce code.
   */
  async openByProduct(
    productCode: string,
    extras: { queryParams?: Record<string, string> } = {}
  ): Promise<boolean> {
    return this.go(this.targetForProduct(productCode, extras.queryParams));
  }

  /**
   * Ouvre un plugin par son id (`transfer`, `account-link`…).
   * Cherche d'abord une capability avec route, puis une entrée Services.
   */
  async openByPlugin(
    pluginId: string,
    extras: { queryParams?: Record<string, string> } = {}
  ): Promise<boolean> {
    return this.go(this.targetForPlugin(pluginId, extras.queryParams));
  }

  /** Navigation brute quand la route est déjà connue (rejeu historique…). */
  async open(
    route: string,
    queryParams?: Record<string, string> | null
  ): Promise<boolean> {
    const trimmed = route?.trim();
    if (!trimmed) {
      return false;
    }
    return this.go({
      route: trimmed,
      queryParams: queryParams ?? undefined
    });
  }

  /** Résolution seule — utile aux tests et aux écrans qui veulent prévisualiser. */
  targetForProduct(
    productCode: string,
    queryParams?: Record<string, string>
  ): LaunchTarget | null {
    return targetFromCapability(this.capabilities.resolve(productCode), queryParams);
  }

  targetForPlugin(
    pluginId: string,
    queryParams?: Record<string, string>
  ): LaunchTarget | null {
    const wanted = (pluginId || '').trim();
    if (!wanted) {
      return null;
    }

    const fromCapability = this.capabilities
      .all()
      .find((c) => c.pluginId === wanted && c.route?.trim());
    if (fromCapability) {
      return targetFromCapability(fromCapability, queryParams);
    }

    const services = [
      ...this.plugins.shellServices(),
      ...this.plugins.serviceGroups().flatMap((g) => g.items)
    ];
    const service = services.find((s) => s.pluginId === wanted && s.route?.trim());
    if (!service?.route) {
      return null;
    }
    return {
      route: service.route.trim(),
      pluginId: wanted,
      queryParams: queryParams ?? service.queryParams
    };
  }

  private async go(target: LaunchTarget | null): Promise<boolean> {
    if (!target) {
      return false;
    }
    await this.router.navigate([target.route], {
      queryParams: target.queryParams ?? null
    });
    return true;
  }
}
