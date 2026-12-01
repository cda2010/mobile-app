import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';

/**
 * Coffre de l'appareil.
 * Native : Capacitor Preferences.
 * Web : le contenu est déjà chiffré par le code secret. Il est conservé pour que
 * rouvrir le navigateur redemande le code, sans le mot de passe.
 * Le jeton d'accès, lui, ne quitte pas la mémoire.
 */
@Injectable({ providedIn: 'root' })
export class SecureStorageService {
  private readonly memory = new Map<string, string>();

  async set(key: string, value: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key, value });
      return;
    }
    this.memory.set(key, value);
    try {
      localStorage.setItem(nom(key), value);
      sessionStorage.setItem(nom(key), value);
    } catch {
      /* mode privé */
    }
  }

  async get(key: string): Promise<string | null> {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key });
      return value;
    }
    if (this.memory.has(key)) {
      return this.memory.get(key) ?? null;
    }
    try {
      const session = sessionStorage.getItem(nom(key));
      if (session !== null) return session;
      return localStorage.getItem(nom(key));
    } catch {
      return null;
    }
  }

  async remove(key: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key });
      return;
    }
    this.memory.delete(key);
    try {
      localStorage.removeItem(nom(key));
      sessionStorage.removeItem(nom(key));
    } catch {
      /* ignore */
    }
  }
}

function nom(key: string): string {
  return `p2.sec.${key}`;
}
