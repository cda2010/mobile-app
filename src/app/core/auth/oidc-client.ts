export interface OidcConfig {
  /** URL du realm, ex. http://localhost:8180/realms/payment */
  issuer: string;
  clientId: string;
  scope: string;
}

interface Tokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}

/** Erreur du endpoint token. `status` vaut 0 quand Keycloak est injoignable. */
export class OidcError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly error?: string
  ) {
    super(message);
  }
}

/**
 * Client Keycloak sans page web : connexion directe (identifiant + mot de passe saisis dans l'app)
 * et rafraîchissement par refresh token offline. Les tokens restent en mémoire ; la persistance du
 * refresh token est laissée à l'appelant (coffre chiffré par le PIN).
 */
export class OidcClient {
  private tokens: Tokens | null = null;
  private refreshing: Promise<void> | null = null;

  /** Appelé quand Keycloak renvoie un nouveau refresh token. */
  onRefreshToken?: (refreshToken: string) => void;

  constructor(private readonly config: OidcConfig) {}

  get refreshToken(): string | null {
    return this.tokens?.refreshToken ?? null;
  }

  /** Claims du token d'accès (non vérifiés : affichage uniquement, l'API vérifie la signature). */
  get claims(): Record<string, unknown> {
    const payload = this.tokens?.accessToken.split('.')[1];
    if (!payload) return {};
    try {
      const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(decodeURIComponent(escape(json))) as Record<string, unknown>;
    } catch {
      return {};
    }
  }

  async passwordLogin(username: string, password: string): Promise<void> {
    await this.tokenRequest({ grant_type: 'password', scope: this.config.scope, username, password });
  }

  /** Reprend une session à partir d'un refresh token enregistré ; lève OidcError si Keycloak le refuse. */
  async resume(refreshToken: string): Promise<void> {
    this.tokens = { accessToken: '', refreshToken, expiresAt: 0 };
    try {
      await this.refresh();
    } catch (err) {
      this.tokens = null;
      throw err;
    }
  }

  /** Token valide au moins `minValiditySeconds` (rafraîchi si besoin) ; null si pas de session. */
  async validAccessToken(minValiditySeconds = 30): Promise<string | null> {
    if (!this.tokens) return null;
    if (this.tokens.expiresAt - Date.now() > minValiditySeconds * 1000) {
      return this.tokens.accessToken;
    }
    try {
      await this.refresh();
      return this.tokens?.accessToken ?? null;
    } catch {
      this.tokens = null;
      return null;
    }
  }

  /** Oublie les tokens en mémoire sans révoquer la session Keycloak. */
  clear(): void {
    this.tokens = null;
  }

  /** Révoque la session Keycloak (refresh token offline compris) et oublie les tokens. */
  async logout(): Promise<void> {
    const refreshToken = this.tokens?.refreshToken;
    this.tokens = null;
    if (refreshToken) {
      await fetch(`${this.config.issuer}/protocol/openid-connect/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: this.config.clientId, refresh_token: refreshToken })
      }).catch(() => undefined);
    }
  }

  private refresh(): Promise<void> {
    const refreshToken = this.tokens?.refreshToken;
    if (!refreshToken) {
      return Promise.reject(new OidcError('Aucune session', 401));
    }
    this.refreshing ??= this.tokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken }).finally(
      () => (this.refreshing = null)
    );
    return this.refreshing;
  }

  private async tokenRequest(body: Record<string, string>): Promise<void> {
    let res: Response;
    try {
      res = await fetch(`${this.config.issuer}/protocol/openid-connect/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: this.config.clientId, ...body })
      });
    } catch {
      throw new OidcError('Serveur de connexion injoignable', 0);
    }
    const json = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };
    if (!res.ok || !json.access_token) {
      throw new OidcError(json.error_description || `Keycloak ${res.status}`, res.status, json.error);
    }
    const previous = this.tokens?.refreshToken;
    this.tokens = {
      accessToken: json.access_token,
      refreshToken: json.refresh_token ?? previous,
      expiresAt: Date.now() + (json.expires_in ?? 0) * 1000
    };
    if (json.refresh_token && json.refresh_token !== previous) {
      this.onRefreshToken?.(json.refresh_token);
    }
  }
}
