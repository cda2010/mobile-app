const CLES = 'p2.bio';

export class BiometrieAnnulee extends Error {
  constructor() {
    super('Biométrie annulée');
    this.name = 'BiometrieAnnulee';
  }
}

interface Sceau {
  v: 1;
  credentialId: string;
  salt: string;
  iv: string;
  data: string;
}

interface PrfResults {
  prf?: { results?: { first?: ArrayBuffer } };
}

/**
 * Le code secret de l'appareil, scellé par l'authentificateur de la plateforme.
 * La biométrie ne remplace pas le mot de passe : elle restitue le code,
 * qui ouvre ensuite le coffre du jeton.
 */
export class Biometrie {
  async disponible(): Promise<boolean> {
    const webauthn = window.PublicKeyCredential;
    if (!webauthn || !window.isSecureContext) return false;
    if (typeof webauthn.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') return false;
    return webauthn.isUserVerifyingPlatformAuthenticatorAvailable();
  }

  async active(): Promise<boolean> {
    return !!this.lire();
  }

  async sceller(pin: string, identifiant: string, nom: string): Promise<void> {
    const salt = crypto.getRandomValues(new Uint8Array(32));
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: 'Coris Money' },
        user: {
          id: crypto.getRandomValues(new Uint8Array(16)),
          name: identifiant,
          displayName: nom
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 }
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred'
        },
        timeout: 60_000,
        extensions: { prf: { eval: { first: salt } } } as AuthenticationExtensionsClientInputs
      }
    })) as PublicKeyCredential | null;
    if (!credential) throw new BiometrieAnnulee();
    const secret = prfDe(credential);
    if (!secret) {
      throw new Error("La biométrie de cet appareil ne peut pas protéger le code");
    }
    await this.ecrire(pin, credential.rawId, salt, secret);
  }

  async ouvrir(): Promise<string> {
    const sceau = this.lire();
    if (!sceau) throw new Error("La biométrie n'est pas activée");
    let assertion: PublicKeyCredential | null;
    try {
      assertion = (await navigator.credentials.get({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          allowCredentials: [{ type: 'public-key', id: depuisBase64(sceau.credentialId) }],
          userVerification: 'required',
          timeout: 60_000,
          extensions: {
            prf: { eval: { first: depuisBase64(sceau.salt) } }
          } as AuthenticationExtensionsClientInputs
        }
      })) as PublicKeyCredential | null;
    } catch (err) {
      if (annulee(err)) throw new BiometrieAnnulee();
      throw err;
    }
    if (!assertion) throw new BiometrieAnnulee();
    const secret = prfDe(assertion);
    if (!secret) {
      this.effacer();
      throw new Error("La biométrie n'a pas pu déverrouiller l'appareil");
    }
    try {
      const clair = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: depuisBase64(sceau.iv) },
        await cleAes(secret),
        depuisBase64(sceau.data)
      );
      return new TextDecoder().decode(clair);
    } catch {
      this.effacer();
      throw new Error("La biométrie n'a pas pu déverrouiller l'appareil");
    }
  }

  effacer(): void {
    try {
      localStorage.removeItem(CLES);
    } catch {
      /* mode privé */
    }
  }

  private lire(): Sceau | null {
    try {
      const brut = localStorage.getItem(CLES);
      if (!brut) return null;
      const sceau = JSON.parse(brut) as Sceau;
      return sceau.v === 1 ? sceau : null;
    } catch {
      return null;
    }
  }

  private async ecrire(pin: string, rawId: ArrayBuffer, salt: Uint8Array, secret: ArrayBuffer): Promise<void> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      await cleAes(secret),
      new TextEncoder().encode(pin)
    );
    const sceau: Sceau = {
      v: 1,
      credentialId: versBase64(rawId),
      salt: versBase64(salt),
      iv: versBase64(iv),
      data: versBase64(data)
    };
    localStorage.setItem(CLES, JSON.stringify(sceau));
  }
}

function prfDe(credential: PublicKeyCredential): ArrayBuffer | null {
  const resultat = credential.getClientExtensionResults() as PrfResults;
  return resultat.prf?.results?.first ?? null;
}

async function cleAes(secret: ArrayBuffer): Promise<CryptoKey> {
  const brut = secret.byteLength === 32 ? secret : await crypto.subtle.digest('SHA-256', secret);
  return crypto.subtle.importKey('raw', brut, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

function annulee(err: unknown): boolean {
  const nom = (err as { name?: string })?.name;
  return nom === 'NotAllowedError' || nom === 'AbortError';
}

function versBase64(buf: ArrayBuffer | Uint8Array): string {
  const octets = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binaire = '';
  octets.forEach((b) => (binaire += String.fromCharCode(b)));
  return btoa(binaire);
}

function depuisBase64(valeur: string): Uint8Array {
  return Uint8Array.from(atob(valeur), (c) => c.charCodeAt(0));
}
