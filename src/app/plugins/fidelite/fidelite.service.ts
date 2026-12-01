import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  FideliteMouvementDto,
  FidelitePalierDto,
  FideliteRecompenseDto,
  FideliteSituationDto,
  Payment2ApiClient
} from '../../core/api/payment2-api.client';
import { type LoyaltyMovement, type LoyaltyReward } from './data';

const TIER_ICONS: Record<string, string> = {
  BRONZE: 'medal-outline',
  SILVER: 'ribbon-outline',
  GOLD: 'trophy-outline',
  PLATINUM: 'diamond-outline'
};

export type FideliteStatus = 'loading' | 'ready' | 'empty' | 'error';

/** Solde, palier et mouvements lus dans payment-fidelite. */
@Injectable({ providedIn: 'root' })
export class FideliteService {
  private readonly api = inject(Payment2ApiClient);
  private tail: Promise<void> = Promise.resolve();

  private readonly statusSignal = signal<FideliteStatus>('loading');
  private readonly programmeIdSignal = signal<string | null>(null);
  private readonly programmeNomSignal = signal('');
  private readonly pointsSignal = signal(0);
  private readonly palierSignal = signal<FidelitePalierDto | null>(null);
  private readonly suivantSignal = signal<FidelitePalierDto | null>(null);
  private readonly resteSignal = signal(0);
  private readonly historySignal = signal<LoyaltyMovement[]>([]);
  private readonly codeSignal = signal<string | null>(null);
  private readonly rewardsSignal = signal<LoyaltyReward[]>([]);

  readonly status = this.statusSignal.asReadonly();
  readonly programmeNom = this.programmeNomSignal.asReadonly();
  readonly points = this.pointsSignal.asReadonly();
  readonly history = this.historySignal.asReadonly();
  readonly rewards = this.rewardsSignal.asReadonly();
  readonly referralCode = this.codeSignal.asReadonly();

  readonly tier = computed(() => {
    const palier = this.palierSignal();
    const code = palier?.code ?? 'BRONZE';
    return {
      label: palier?.label ?? 'Bronze',
      icon: TIER_ICONS[code] ?? 'ribbon-outline',
      perks: palier?.avantages ?? []
    };
  });

  readonly nextTier = computed(() => {
    const next = this.suivantSignal();
    return next ? { label: next.label, minPoints: next.seuilPoints } : null;
  });

  readonly pointsToNext = computed(() => this.resteSignal());

  readonly progressToNext = computed(() => {
    const current = this.palierSignal();
    const next = this.suivantSignal();
    if (!current || !next) return 100;
    const span = next.seuilPoints - current.seuilPoints;
    if (span <= 0) return 100;
    return Math.min(100, Math.round(((this.pointsSignal() - current.seuilPoints) / span) * 100));
  });

  constructor() {
    void this.refresh();
  }

  refresh(): Promise<void> {
    return this.enqueue(() => this.load());
  }

  obtenirCode(): Promise<string> {
    return this.enqueue(async () => {
      const programmeId = this.requiredProgramme();
      const created = await firstValueFrom(this.api.parrainer(programmeId));
      this.codeSignal.set(created.code);
      return created.code;
    });
  }

  accepterCode(code: string): Promise<void> {
    return this.enqueue(async () => {
      const programmeId = this.requiredProgramme();
      const trimmed = code.trim();
      if (!trimmed) {
        throw new Error('Le code est requis');
      }
      await firstValueFrom(this.api.accepterParrainage(trimmed));
      await this.reload(programmeId);
    });
  }

  canRedeem(reward: LoyaltyReward): boolean {
    return this.pointsSignal() >= reward.cost;
  }

  echanger(code: string): Promise<{ title: string; points: number }> {
    return this.enqueue(async () => {
      const programmeId = this.requiredProgramme();
      const exchanged = await firstValueFrom(this.api.echangerRecompense(programmeId, code));
      await this.reload(programmeId);
      return { title: exchanged.titre, points: exchanged.pointsRestants };
    });
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.tail.then(task, task);
    this.tail = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  private async load(): Promise<void> {
    this.statusSignal.set('loading');
    try {
      const programmes = await firstValueFrom(this.api.listProgrammesFidelite());
      const programme = programmes[0];
      if (!programme) {
        this.programmeIdSignal.set(null);
        this.statusSignal.set('empty');
        return;
      }
      this.programmeIdSignal.set(programme.id);
      this.programmeNomSignal.set(programme.nom);
      if (programme.portee !== 'UNITE') {
        await firstValueFrom(this.api.adhererProgramme(programme.id));
      }
      await this.reload(programme.id);
      this.statusSignal.set('ready');
    } catch {
      this.statusSignal.set('error');
    }
  }

  private async reload(programmeId: string): Promise<void> {
    const [solde, mouvements, recompenses] = await Promise.all([
      firstValueFrom(this.api.soldeFidelite(programmeId)),
      firstValueFrom(this.api.mouvementsFidelite(programmeId)),
      firstValueFrom(this.api.recompensesFidelite(programmeId))
    ]);
    this.apply(solde, mouvements);
    this.rewardsSignal.set(recompenses.map(reward));
  }

  private apply(solde: FideliteSituationDto, mouvements: FideliteMouvementDto[]): void {
    this.pointsSignal.set(solde.points ?? 0);
    this.palierSignal.set(solde.palier ?? null);
    this.suivantSignal.set(solde.palierSuivant ?? null);
    this.resteSignal.set(solde.pointsPourSuivant ?? 0);
    this.historySignal.set(
      mouvements.map((mouvement) => ({
        id: mouvement.id,
        label: mouvement.motif,
        points: mouvement.points,
        at: mouvement.createdAt,
        kind: mouvement.points < 0 ? 'redeem' : 'earn'
      }))
    );
  }

  private requiredProgramme(): string {
    const programmeId = this.programmeIdSignal();
    if (!programmeId) {
      throw new Error('Aucun programme');
    }
    return programmeId;
  }
}

function reward(dto: FideliteRecompenseDto): LoyaltyReward {
  const categorie = dto.categorie;
  const category: LoyaltyReward['category'] =
    categorie === 'cashback' || categorie === 'fee' || categorie === 'gift' || categorie === 'partner'
      ? categorie
      : 'gift';
  return {
    id: dto.code,
    title: dto.titre,
    description: dto.description,
    cost: dto.cout,
    icon: dto.icone,
    category
  };
}

export function fideliteErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    if (body && typeof body === 'object' && typeof body.message === 'string' && body.message) {
      return body.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
