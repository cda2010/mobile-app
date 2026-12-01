import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_INVITES,
  MY_REFERRAL_CODE,
  REWARD_FILLEUL,
  REWARD_PARRAIN,
  STATUS_LABELS,
  type ReferralInvite,
  type ReferralStatus
} from './data';

/** État runtime du parrainage (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class ParrainageService {
  private readonly invitesSignal = signal<ReferralInvite[]>(
    INITIAL_INVITES.map((i) => ({ ...i }))
  );
  private readonly codeSignal = signal(MY_REFERRAL_CODE);
  private readonly appliedCodeSignal = signal<string | null>(null);

  readonly invites = this.invitesSignal.asReadonly();
  readonly myCode = this.codeSignal.asReadonly();
  readonly appliedCode = this.appliedCodeSignal.asReadonly();
  readonly rewardParrain = REWARD_PARRAIN;
  readonly rewardFilleul = REWARD_FILLEUL;

  readonly invitedCount = computed(() => this.invitesSignal().length);
  readonly rewardedCount = computed(
    () => this.invitesSignal().filter((i) => i.status === 'REWARDED').length
  );
  readonly pendingCount = computed(
    () => this.invitesSignal().filter((i) => i.status === 'PENDING').length
  );
  readonly earnedPoints = computed(() =>
    this.invitesSignal()
      .filter((i) => i.status === 'REWARDED')
      .reduce((sum, i) => sum + i.rewardPoints, 0)
  );

  statusLabel(status: ReferralStatus): string {
    return STATUS_LABELS[status];
  }

  shareMessage(): string {
    return `Rejoins Coris Money avec mon code ${this.codeSignal()} et gagne ${REWARD_FILLEUL} pts. Moi aussi j’en gagne ${REWARD_PARRAIN} !`;
  }

  /** Simule l’envoi d’une invitation (ajoute un PENDING). */
  invite(name: string, phone?: string): ReferralInvite {
    const row: ReferralInvite = {
      id: 'ref-' + Date.now(),
      name: name.trim() || 'Invité',
      phone: phone?.trim() || undefined,
      status: 'PENDING',
      at: new Date().toISOString(),
      rewardPoints: REWARD_PARRAIN
    };
    this.invitesSignal.update((list) => [row, ...list]);
    return row;
  }

  /** Filleul saisit un code parrain → bonus démo. */
  applyCode(raw: string): { ok: boolean; message: string } {
    const code = raw.trim().toUpperCase();
    if (!code) return { ok: false, message: 'Saisissez un code.' };
    if (code === this.codeSignal()) {
      return { ok: false, message: 'Vous ne pouvez pas utiliser votre propre code.' };
    }
    if (this.appliedCodeSignal()) {
      return { ok: false, message: 'Un code a déjà été appliqué sur ce compte.' };
    }
    this.appliedCodeSignal.set(code);
    return {
      ok: true,
      message: `Code ${code} accepté — +${REWARD_FILLEUL} pts (démo).`
    };
  }

  /** Fait progresser une invitation PENDING → JOINED → REWARDED (démo). */
  advance(id: string): ReferralInvite | null {
    let updated: ReferralInvite | null = null;
    this.invitesSignal.update((list) =>
      list.map((i) => {
        if (i.id !== id) return i;
        const next: ReferralStatus =
          i.status === 'PENDING' ? 'JOINED' : i.status === 'JOINED' ? 'REWARDED' : i.status;
        updated = { ...i, status: next };
        return updated;
      })
    );
    return updated;
  }
}
