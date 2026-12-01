export interface VaultStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

interface Sealed {
  v: 1;
  salt: string;
  iv: string;
  data: string;
  failures: number;
}

export const MAX_PIN_ATTEMPTS = 5;
const ITERATIONS = 200_000;

export class WrongPinError extends Error {
  constructor(readonly remaining: number) {
    super('Code incorrect');
  }
}

/** Trop d'essais ou coffre absent : le secret est effacé, il faut se réenrôler. */
export class VaultLockedError extends Error {
  constructor() {
    super('Coffre verrouillé');
  }
}

/**
 * Secret (refresh token) chiffré en AES-GCM avec une clé dérivée du PIN (PBKDF2).
 * Un mauvais PIN fait échouer le déchiffrement ; après MAX_PIN_ATTEMPTS échecs le coffre est effacé.
 * La clé reste en mémoire tant que l'app est déverrouillée pour réenregistrer un secret renouvelé.
 */
export class PinVault {
  private key: CryptoKey | null = null;
  private salt: Uint8Array | null = null;

  constructor(
    private readonly storage: VaultStorage,
    private readonly storageKey = 'auth.vault'
  ) {}

  async exists(): Promise<boolean> {
    return !!(await this.read());
  }

  async create(pin: string, secret: string): Promise<void> {
    this.salt = crypto.getRandomValues(new Uint8Array(16));
    this.key = await deriveKey(pin, this.salt);
    await this.write(secret, 0);
  }

  async unlock(pin: string): Promise<string> {
    const sealed = await this.read();
    if (!sealed) throw new VaultLockedError();
    const salt = fromBase64(sealed.salt);
    const key = await deriveKey(pin, salt);
    let secret: string;
    try {
      const plain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromBase64(sealed.iv) },
        key,
        fromBase64(sealed.data)
      );
      secret = new TextDecoder().decode(plain);
    } catch {
      const failures = sealed.failures + 1;
      if (failures >= MAX_PIN_ATTEMPTS) {
        await this.wipe();
        throw new VaultLockedError();
      }
      await this.storage.set(this.storageKey, JSON.stringify({ ...sealed, failures }));
      throw new WrongPinError(MAX_PIN_ATTEMPTS - failures);
    }
    this.key = key;
    this.salt = salt;
    if (sealed.failures > 0) {
      await this.write(secret, 0);
    }
    return secret;
  }

  /** Réenregistre le secret avec la clé du dernier déverrouillage ; sans effet si verrouillé. */
  async update(secret: string): Promise<void> {
    if (this.key) await this.write(secret, 0);
  }

  lock(): void {
    this.key = null;
    this.salt = null;
  }

  async wipe(): Promise<void> {
    this.lock();
    await this.storage.remove(this.storageKey);
  }

  private async read(): Promise<Sealed | null> {
    const raw = await this.storage.get(this.storageKey);
    if (!raw) return null;
    try {
      const sealed = JSON.parse(raw) as Sealed;
      return sealed.v === 1 ? sealed : null;
    } catch {
      return null;
    }
  }

  private async write(secret: string, failures: number): Promise<void> {
    if (!this.key || !this.salt) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, new TextEncoder().encode(secret));
    const sealed: Sealed = {
      v: 1,
      salt: toBase64(this.salt),
      iv: toBase64(iv),
      data: toBase64(new Uint8Array(data)),
      failures
    };
    await this.storage.set(this.storageKey, JSON.stringify(sealed));
  }
}

async function deriveKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
