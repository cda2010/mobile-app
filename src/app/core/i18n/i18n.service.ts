import { ApplicationRef, Injectable, inject, signal } from '@angular/core';
import type { PluginLocale, PluginMessageBundle } from '@coris/plugin-sdk';
import { SecureStorageService } from '../storage/secure-storage.service';
import { AppLocale, MESSAGES } from './messages';

const STORAGE_KEY = 'locale';

/** Remplace les jetons `{{name}}` par la valeur fournie, sinon laisse le jeton. */
function interpolate(text: string, params: Record<string, string | number>): string {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
}

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly storage = inject(SecureStorageService);
  private readonly appRef = inject(ApplicationRef);
  readonly locale = signal<AppLocale>('fr');

  /** Dictionnaires runtime = core + bundles plugins enregistrés. */
  private readonly dict: Record<PluginLocale, Record<string, string>> = {
    fr: { ...MESSAGES.fr },
    en: { ...MESSAGES.en }
  };

  async bootstrap(): Promise<void> {
    const saved = await this.storage.get(STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') {
      this.locale.set(saved);
    }
  }

  /**
   * Fusionne un bundle (plugin ou shell). Les clés du bundle écrasent les existantes.
   * Appelé au bootstrap pour chaque plugin activé.
   */
  registerMessages(bundle: PluginMessageBundle | undefined): void {
    if (!bundle) return;
    for (const loc of ['fr', 'en'] as const) {
      const part = bundle[loc];
      if (!part) continue;
      Object.assign(this.dict[loc], part);
    }
  }

  t(key: string, params?: Record<string, string | number>): string {
    const loc = this.locale();
    const raw =
      loc === 'fr'
        ? this.dict.fr[key] ?? key
        : this.dict.en[key] ?? this.dict.fr[key] ?? key;
    return params ? interpolate(raw, params) : raw;
  }

  async setLocale(locale: AppLocale): Promise<void> {
    this.locale.set(locale);
    await this.storage.set(STORAGE_KEY, locale);
    // Rafraîchit immédiatement tous les `| t` (pipes impurs) dans l’app.
    this.appRef.tick();
  }

  async toggle(): Promise<void> {
    await this.setLocale(this.locale() === 'fr' ? 'en' : 'fr');
  }
}
