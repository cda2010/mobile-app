import { Route, Routes } from '@angular/router';

/**
 * Fusionne les routes plugins dans la config shell.
 * - `pluginRoot` → avant les redirects finaux (`''` / `**`)
 * - `pluginTabs` → enfants de `tabs`, avant le redirect `'' → home`
 */
export function mergePluginRoutes(
  shell: Routes,
  pluginRoot: Route[],
  pluginTabs: Route[]
): Routes {
  const merged = shell.map((route) => {
    if (route.path !== 'tabs' || !route.children?.length) {
      return route;
    }
    const children = [...route.children];
    const existing = new Set(children.map((c) => c.path));
    const toAdd = pluginTabs.filter((t) => !existing.has(t.path));
    const redirectIdx = children.findIndex((c) => c.path === '' && !!c.redirectTo);
    if (redirectIdx >= 0) {
      children.splice(redirectIdx, 0, ...toAdd);
    } else {
      children.push(...toAdd);
    }
    return { ...route, children };
  });

  const rootExisting = new Set(merged.map((r) => r.path));
  const rootToAdd = pluginRoot.filter((r) => !rootExisting.has(r.path));
  if (!rootToAdd.length) return merged;

  const cut = merged.findIndex(
    (r) => (r.path === '' && !!r.redirectTo) || r.path === '**'
  );
  if (cut < 0) return [...merged, ...rootToAdd];
  return [...merged.slice(0, cut), ...rootToAdd, ...merged.slice(cut)];
}
