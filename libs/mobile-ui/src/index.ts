/**
 * @coris/mobile-ui — Design System Coris Money (Phase 2).
 * Tokens / utilitaires CSS restent dans src/theme + src/global.scss
 * jusqu’à extraction complète des composants présentations.
 *
 * Structure cible :
 * button/ input/ card/ money/ account/ service/
 * modal/ bottom-sheet/ otp/ pin/ result/ pending/ theme/
 */

/** Marqueur de package — les composants Angular arriveront ici progressivement. */
export const MOBILE_UI_VERSION = '0.1.0';

export interface ShellServiceTile {
  id: string;
  label: string;
  icon: string;
  route?: string;
  queryParams?: Record<string, string>;
  pluginId?: string;
  order?: number;
  enabled?: boolean;
}
