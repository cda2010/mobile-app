/** Cible de navigation résolue — route Angular + contexte plugin. */
export interface LaunchTarget {
  route: string;
  pluginId?: string;
  queryParams?: Record<string, string>;
}

/** Extrait la route d'une capability — pure, testable hors Angular. */
export function targetFromCapability(
  capability: { route?: string | null; pluginId: string } | undefined,
  queryParams?: Record<string, string>
): LaunchTarget | null {
  if (!capability) {
    return null;
  }
  const route = capability.route?.trim();
  if (!route) {
    return null;
  }
  return {
    route,
    pluginId: capability.pluginId,
    queryParams
  };
}
