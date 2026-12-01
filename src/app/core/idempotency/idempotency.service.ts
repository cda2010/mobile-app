import { Injectable } from '@angular/core';

/** Une seule clé par tentative financière — les retries réseau réutilisent la même. */
@Injectable({ providedIn: 'root' })
export class IdempotencyService {
  private readonly keys = new Map<string, string>();

  /** Retourne la clé existante pour `attemptId`, ou en crée une. */
  keyFor(attemptId: string): string {
    const existing = this.keys.get(attemptId);
    if (existing) {
      return existing;
    }
    const key = crypto.randomUUID();
    this.keys.set(attemptId, key);
    return key;
  }

  clear(attemptId: string): void {
    this.keys.delete(attemptId);
  }

  newAttempt(): { attemptId: string; idempotencyKey: string } {
    const attemptId = crypto.randomUUID();
    return { attemptId, idempotencyKey: this.keyFor(attemptId) };
  }
}
