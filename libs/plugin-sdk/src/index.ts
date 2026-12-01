/** @coris/plugin-sdk — contrat plugins mobile (CDC). */

import type { Type } from '@angular/core';
import type { Route } from '@angular/router';

export interface PluginRoute {
  path: string;
  loadComponent?: () => Promise<Type<unknown>>;
  children?: Route[];
  /**
   * Où monter la route.
   * - `root` (défaut) → `/<path>`
   * - `tabs` → `/tabs/<path>`
   */
  parent?: 'root' | 'tabs';
  /** Défaut true. `false` pour routes publiques (ex. onboarding). */
  auth?: boolean;
}

export interface PluginMenuItem {
  /** Identifiant stable (tracking / hub). */
  id?: string;
  label: string;
  icon: string;
  route: string;
  /** Sous-titre dans le hub plugin. */
  sub?: string;
  order?: number;
  permission?: string;
}

/**
 * Entrée affichable dans ServiceGrid / page Services.
 * Le Shell ne connaît pas le plugin — uniquement ces champs.
 */
export interface PluginServiceEntry {
  id: string;
  label: string;
  icon: string;
  pluginId: string;
  route: string;
  queryParams?: Record<string, string>;
  order: number;
  enabled: boolean;
  permission?: string;
  /** Groupe page Services (ex. « Transferts »). Absent = pas listé sur Services. */
  group?: string;
  /** Sous-titre page Services. */
  sub?: string;
  /**
   * Afficher dans la grille d’accueil.
   * Défaut : true si `group` absent, false sinon (évite de doubler Envoyer/Demander).
   */
  showOnHome?: boolean;
}

/** Ligne réglages Profil — route uniquement, jamais d’import cross-plugin. */
export interface PluginProfileEntry {
  id: string;
  label: string;
  icon: string;
  order: number;
  route?: string;
  queryParams?: Record<string, string>;
  value?: string;
  /** Déclenche logout côté shell (auth). */
  logout?: boolean;
  permission?: string;
}

/** Action rapide optionnelle exposée au catalogue shell. */
export interface PluginQuickActionEntry {
  id: string;
  label: string;
  icon: string;
  tone: 'primary' | 'ink' | 'soft';
  route?: string;
  queryParams?: Record<string, string>;
  locked?: boolean;
  order?: number;
  permission?: string;
}

/** Flow money-movement — enregistré dans le registry shell. */
export interface PluginFlowEntry {
  id: string;
  flow: {
    title: string;
    sub: string;
    chips: string[];
    channelCards?: { icon: string; label: string }[];
    contacts: boolean;
    label: string;
    feeRate: number;
    feeNote: string;
    delay: string;
    delayShort: string;
    okTitle: string;
    refLabel?: string;
    refIcon?: string;
    refValue?: string;
    partyLabel?: string;
    partyName?: string;
    partySub?: string;
    partyIcon?: string;
  };
  limit: { used: number; max: number; verb: string };
  successBody?: (ctx: {
    amount: number;
    contactName: string;
    channel: number;
    w2bReversed: boolean;
    formatFcfa: (n: number) => string;
  }) => string;
}

/** Onglet barre basse — le Shell compose left / FAB / right via `order` + `fab`. */
export interface PluginTabEntry {
  id: string;
  label: string;
  icon: string;
  route: string;
  order: number;
  /** Slot central (encoche + FAB Services). */
  fab?: boolean;
  permission?: string;
}

/** Contenu info-list rendu par shell `/list?id=…`. */
export interface PluginInfoListEntry {
  id: string;
  title: string;
  sub: string;
  groups: {
    title: string;
    items: {
      icon: string;
      label: string;
      sub: string;
      value?: string;
      valueColor?: string;
      successTitle?: string;
      successBody?: string;
    }[];
  }[];
  ctaLabel?: string;
  ctaSuccessTitle?: string;
  ctaSuccessBody?: string;
}

/**
 * Widget embarqué sur l’accueil (ex. bandeau pub).
 * Le Shell monte `component` via `NgComponentOutlet` — aucun import cross-plugin.
 */
export interface PluginHomeWidgetEntry {
  id: string;
  /** Ordre d’affichage sous la grille services (croissant). */
  order: number;
  component: Type<unknown>;
  enabled?: boolean;
  permission?: string;
}

/**
 * Produit du catalogue payment-2 servi par un plugin.
 *
 * C'est le seul lien déclaré entre un code produit et l'écran qui sait le jouer.
 * Le shell et le core ne connaissent aucun code produit : ils interrogent le
 * registre de capabilities, qui répond ce que les plugins chargés déclarent.
 */
export interface PluginCapability {
  /** Code produit catalogue — ex. `ACCOUNT_TRANSFER`. */
  id: string;
  description?: string;
  /** Autres codes que payment-2 peut renvoyer pour le même produit. */
  aliases?: string[];
  /**
   * Libellé de repli. Le nom courant d'un produit vient du catalogue payment-2 ;
   * celui-ci ne s'affiche que si le catalogue ne répond pas.
   */
  label?: string;
  /** Écran qui sait démarrer ou rejouer ce produit. */
  route?: string;
  /** Icône des lignes d'historique de ce produit. */
  icon?: string;
  /** Demande une puce de filtre dans l'historique, avec son libellé court. */
  historyFilter?: { label: string };
  /**
   * Demande une action dans la liste des comptes du shell — rattacher un
   * compte, le clôturer… Le shell affiche ce que les plugins déclarent et
   * n'affiche rien si personne ne le demande : il n'a donc pas à connaître le
   * produit qui rend le service. Nécessite `route`.
   */
  accountAction?: { label: string; icon?: string; order?: number };
}

/**
 * Catégorie du plugin.
 * - `feature` : produit utilisateur (Services, home, QA, tabs…)
 * - `tool` : infrastructure réutilisable, non exposée au catalogue UI
 */
export type PluginKind = 'feature' | 'tool';

/** Locales supportées par le shell. */
export type PluginLocale = 'fr' | 'en';

/**
 * Dictionnaire i18n du plugin.
 * Stratégie shell : le texte FR sert de clé ; `fr` ne contient que les clés sémantiques.
 */
export type PluginMessageBundle = Partial<Record<PluginLocale, Record<string, string>>>;

export interface AppEvent<T = unknown> {
  type: string;
  payload?: T;
  at?: string;
}

/**
 * Environnement injecté au plugin.
 * Les champs optionnels permettent une migration progressive.
 */
export interface PluginContext {
  apiBaseUrl: string;
  gatewayBaseUrl?: string;
  publish: (event: AppEvent) => void;
  hasPermission: (permission: string) => boolean;
  /** Accès lazy aux services shell (évite couplage fort). */
  get?: <T>(token: unknown) => T;
}

export interface MobilePlugin {
  id: string;
  name: string;
  version: string;
  /**
   * `feature` (défaut) = visible catalogue.
   * `tool` = routes/capabilities seulement, pas de tuiles UI.
   */
  readonly kind?: PluginKind;
  initialize(context: PluginContext): Promise<void>;
  routes(): PluginRoute[];
  /** Navigation interne du module — consommée par `p2-plugin-hub`. */
  menu(): PluginMenuItem[];
  /** Tuiles / raccourcis / entrées Services exposés au Shell. */
  services?(): PluginServiceEntry[];
  /** Lignes Profil (optionnel). */
  profileEntries?(): PluginProfileEntry[];
  /** Actions rapides additionnelles (optionnel — le shell garde encore un catalogue local). */
  quickActions?(): PluginQuickActionEntry[];
  /**
   * Flows money-movement enregistrés dans le moteur shell `/flow`.
   * Structure alignée sur `MoneyFlowRegistration` (core/money-flow).
   */
  flows?(): PluginFlowEntry[];
  /** Onglets barre basse (optionnel). */
  tabs?(): PluginTabEntry[];
  /** Info-lists `/list?id=` (optionnel). */
  infoLists?(): PluginInfoListEntry[];
  /** Widgets d’accueil (optionnel — ex. carrousel offres). */
  homeWidgets?(): PluginHomeWidgetEntry[];
  /**
   * Traductions du plugin — fusionnées dans `I18nService` au bootstrap.
   * Chaque plugin apporte son propre dictionnaire (pas de monolithe central).
   */
  messages?(): PluginMessageBundle;
  capabilities?(): PluginCapability[];
  permissions(): string[];
  destroy(): Promise<void>;
}

export const APP_EVENTS = {
  USER_LOGGED_IN: 'USER_LOGGED_IN',
  USER_LOGGED_OUT: 'USER_LOGGED_OUT',
  PLUGIN_LOADED: 'PLUGIN_LOADED',
  PAYMENT_CREATED: 'PAYMENT_CREATED',
  PAYMENT_COMPLETED: 'PAYMENT_COMPLETED',
  PAYMENT_FAILED: 'PAYMENT_FAILED',
  PAYMENT_PENDING: 'PAYMENT_PENDING',
  NOTIFICATION_RECEIVED: 'NOTIFICATION_RECEIVED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  /** Tool checkout — paiement validé (PIN OK + commit). */
  CHECKOUT_SUCCEEDED: 'CHECKOUT_SUCCEEDED',
  CHECKOUT_CANCELLED: 'CHECKOUT_CANCELLED'
} as const;

export type AppEventType = (typeof APP_EVENTS)[keyof typeof APP_EVENTS];
