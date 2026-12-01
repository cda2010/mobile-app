import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { SecureStorageService } from '../storage/secure-storage.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { APP_EVENTS } from '../plugin/plugin.types';
import { OidcClient, OidcError } from './oidc-client';
import { PinVault, VaultLockedError, WrongPinError } from './pin-vault';
import { appareilEstActif, declarerAppareil, oublierAppareil } from './appareil';
import { Biometrie } from './biometrie';

const LEGACY_KEYS = ['access_token', 'user_profile', 'oidc.session', 'oidc.pending'];
const PROFILE_KEY = 'auth.profile';
const BASE_PERMISSIONS = ['PAYMENT.TRANSFER.CREATE', 'PAYMENT.BILL.CREATE', 'PAYMENT.HISTORY.READ'];

export interface SessionUser {
  id: string;
  displayName: string;
  permissions: string[];
}

/** Utilisateur enrôlé sur l'appareil, affiché sur l'écran PIN avant déverrouillage. */
export interface EnrolledProfile {
  username: string;
  displayName: string;
}

/**
 * Session Keycloak sans page web :
 * 1. enrôlement : identifiant + mot de passe saisis dans l'app, puis choix d'un PIN ;
 * 2. le refresh token offline est chiffré par le PIN (PinVault) et conservé sur l'appareil ;
 * 3. chaque ouverture : le PIN, ou la biométrie qui le restitue, déchiffre le refresh token.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storage = inject(SecureStorageService);
  private readonly events = inject(EventBusService);
  private readonly router = inject(Router);
  private readonly vault = new PinVault(this.storage);
  private readonly biometrie = new Biometrie();
  private readonly oidc = new OidcClient({
    issuer: environment.oidc.issuer,
    clientId: environment.oidc.clientId,
    scope: environment.oidc.scopes
  });

  readonly user = signal<SessionUser | null>(null);
  readonly enrolled = signal<EnrolledProfile | null>(null);
  readonly ready = signal(false);
  /** Message à afficher sur l'écran d'enrôlement (session expirée, trop d'essais…). */
  readonly notice = signal<string | null>(null);

  constructor() {
    this.oidc.onRefreshToken = (token) => void this.vault.update(token);
  }

  async bootstrap(): Promise<void> {
    await Promise.all(LEGACY_KEYS.map((k) => this.storage.remove(k)));
    const raw = await this.storage.get(PROFILE_KEY);
    if (raw && (await this.vault.exists())) {
      this.enrolled.set(JSON.parse(raw) as EnrolledProfile);
    } else {
      await this.forget();
    }
    this.ready.set(true);
  }

  /** true si un token payment-2 valide est disponible (rafraîchi au besoin). */
  async ensurePayment2Session(): Promise<boolean> {
    return !!(await this.getAccessToken());
  }

  async getAccessToken(): Promise<string | null> {
    const token = await this.oidc.validAccessToken();
    if (!token && this.user()) {
      this.user.set(null);
    }
    return token;
  }

  isAuthenticated(): boolean {
    return !!this.user();
  }

  hasPermission(permission: string): boolean {
    return this.user()?.permissions.includes(permission) ?? false;
  }

  /** Étape 1 de l'enrôlement : vérifie l'identifiant et le mot de passe auprès de Keycloak. */
  async verifyCredentials(username: string, password: string): Promise<void> {
    try {
      await this.oidc.passwordLogin(username.trim(), password);
    } catch (err) {
      throw new Error(credentialsMessage(err));
    }
  }

  /** Étape 2 de l'enrôlement : chiffre le refresh token avec le PIN choisi et ouvre la session. */
  async completeEnrollment(pin: string): Promise<void> {
    const refreshToken = this.oidc.refreshToken;
    const token = await this.oidc.validAccessToken();
    if (!refreshToken || !token) {
      throw new Error('Session expirée, recommencez la connexion');
    }
    await declarerAppareil(token);
    await this.vault.create(pin, refreshToken);
    const c = this.oidc.claims;
    const profile: EnrolledProfile = {
      username: String(c['preferred_username'] ?? ''),
      displayName: displayName(c)
    };
    await this.storage.set(PROFILE_KEY, JSON.stringify(profile));
    this.enrolled.set(profile);
    await this.startSession();
  }

  /**
   * Déverrouillage par PIN. Lève WrongPinError (essais restants) ; renvoie vers l'enrôlement si le
   * coffre est effacé ou si Keycloak refuse le refresh token (session révoquée ou expirée).
   */
  async unlock(pin: string): Promise<void> {
    let refreshToken: string;
    try {
      refreshToken = await this.vault.unlock(pin);
    } catch (err) {
      if (err instanceof VaultLockedError) {
        await this.resetDevice('Trop de codes incorrects : reconnectez-vous avec votre mot de passe.');
      }
      throw err;
    }
    try {
      await this.oidc.resume(refreshToken);
      const token = await this.oidc.validAccessToken();
      if (token && !(await appareilEstActif(token))) {
        await this.resetDevice('Cet appareil a été révoqué. Reconnectez-vous avec votre mot de passe.');
        throw new VaultLockedError();
      }
      if (token) {
        await declarerAppareil(token).catch(() => undefined);
      }
    } catch (err) {
      this.vault.lock();
      if (err instanceof OidcError && err.status !== 0 && err.status < 500) {
        await this.resetDevice('Votre session a expiré : reconnectez-vous avec votre mot de passe.');
      }
      throw err;
    }
    await this.startSession();
  }

  /** La biométrie est activée sur cet appareil. */
  biometrieActive(): Promise<boolean> {
    return this.biometrie.active();
  }

  /** L'appareil a un authentificateur de plateforme. */
  biometrieDisponible(): Promise<boolean> {
    return this.biometrie.disponible();
  }

  /**
   * Scelle le code secret derrière l'authentificateur de l'appareil.
   * Le mot de passe Keycloak n'est pas concerné.
   */
  async activerBiometrie(pin: string): Promise<void> {
    if (!(await this.biometrie.disponible())) {
      throw new Error("La biométrie n'est pas disponible sur cet appareil");
    }
    try {
      await this.vault.unlock(pin);
    } catch (err) {
      if (err instanceof WrongPinError) throw new Error('Code incorrect');
      if (err instanceof VaultLockedError) {
        await this.resetDevice('Trop de codes incorrects : reconnectez-vous avec votre mot de passe.');
      }
      throw err;
    }
    const profile = this.enrolled();
    await this.biometrie.sceller(pin, profile?.username || 'client', profile?.displayName || 'Client');
  }

  async desactiverBiometrie(): Promise<void> {
    this.biometrie.effacer();
  }

  /** Déverrouille avec la biométrie, puis reprend la session comme avec le code. */
  async unlockBiometrie(): Promise<void> {
    const pin = await this.biometrie.ouvrir();
    await this.unlock(pin);
  }

  /** Verrouille l'app : retour à l'écran PIN, l'appareil reste enrôlé. */
  async logout(): Promise<void> {
    this.oidc.clear();
    this.vault.lock();
    this.user.set(null);
    this.events.publish({ type: APP_EVENTS.USER_LOGGED_OUT });
    await this.router.navigateByUrl('/login');
  }

  /** Révoque la session Keycloak et efface l'enrôlement (code oublié, changement de compte). */
  async resetDevice(notice: string | null = null): Promise<void> {
    const token = await this.oidc.validAccessToken();
    if (token) {
      await oublierAppareil(token).catch(() => undefined);
    }
    await this.oidc.logout();
    await this.forget();
    this.user.set(null);
    this.notice.set(notice);
    await this.router.navigateByUrl('/enroll');
  }

  private async startSession(): Promise<void> {
    const c = this.oidc.claims;
    const roles = Array.isArray(c['roles']) ? (c['roles'] as string[]) : [];
    const profile: SessionUser = {
      id: String(c['sub'] ?? ''),
      displayName: displayName(c),
      permissions: [...BASE_PERMISSIONS, ...roles]
    };
    this.user.set(profile);
    this.events.publish({ type: APP_EVENTS.USER_LOGGED_IN, payload: profile });
    await this.router.navigateByUrl('/tabs/home');
  }

  private async forget(): Promise<void> {
    await this.vault.wipe();
    this.biometrie.effacer();
    await this.storage.remove(PROFILE_KEY);
    this.enrolled.set(null);
  }
}

function displayName(c: Record<string, unknown>): string {
  return String(c['name'] ?? c['preferred_username'] ?? 'Utilisateur');
}

function credentialsMessage(err: unknown): string {
  if (err instanceof OidcError) {
    if (err.status === 0) return 'Serveur de connexion injoignable';
    if (err.error === 'invalid_grant') return 'Identifiant ou mot de passe incorrect';
    if (err.error === 'unauthorized_client') return 'Connexion directe non autorisée pour cette application';
  }
  return 'Connexion impossible, réessayez';
}
