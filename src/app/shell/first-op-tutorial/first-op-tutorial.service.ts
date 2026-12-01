import { Injectable, computed, signal } from '@angular/core';
import {
  stepsFor,
  type FirstOpContext,
  type FirstOpStep
} from './first-op-tutorial.steps';

const DONE_KEY = 'cm.firstOpTutorial.done.v2';

/** Coachmark « première opération » — transfert ou facture. */
@Injectable({ providedIn: 'root' })
export class FirstOpTutorialService {
  private readonly active = signal(false);
  private readonly context = signal<FirstOpContext | null>(null);
  private readonly index = signal(0);
  private readonly doneFlag = signal(this.readDone());

  readonly visible = computed(() => this.active());
  readonly stepIndex = computed(() => this.index());
  readonly currentContext = computed(() => this.context());
  readonly done = this.doneFlag.asReadonly();

  readonly steps = computed((): FirstOpStep[] => {
    const ctx = this.context();
    return ctx ? stepsFor(ctx) : [];
  });

  readonly current = computed((): FirstOpStep | null => {
    const list = this.steps();
    const i = this.index();
    return list[i] ?? null;
  });

  readonly isLast = computed(() => {
    const list = this.steps();
    return list.length > 0 && this.index() >= list.length - 1;
  });

  readonly progressLabel = computed(() => {
    const list = this.steps();
    if (!list.length) return '';
    return `${this.index() + 1} / ${list.length}`;
  });

  /** Démarre si pas encore terminé (1re visite transfert / factures). */
  maybeStart(context: FirstOpContext): void {
    if (this.doneFlag() || this.active()) return;
    this.context.set(context);
    this.index.set(0);
    this.active.set(true);
  }

  /** Force le démarrage (revoir depuis Profil / À faire). */
  start(context: FirstOpContext): void {
    this.context.set(context);
    this.index.set(0);
    this.active.set(true);
  }

  next(): void {
    if (this.isLast()) {
      this.complete();
      return;
    }
    this.index.update((i) => i + 1);
  }

  skip(): void {
    this.complete();
  }

  complete(): void {
    this.active.set(false);
    this.context.set(null);
    this.index.set(0);
    this.doneFlag.set(true);
    try {
      localStorage.setItem(DONE_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  /** Permet de rejouer le tutoriel. */
  reset(): void {
    this.doneFlag.set(false);
    this.active.set(false);
    this.context.set(null);
    this.index.set(0);
    try {
      localStorage.removeItem(DONE_KEY);
    } catch {
      /* ignore */
    }
  }

  private readDone(): boolean {
    try {
      // Nettoie l’ancienne clé si présente.
      localStorage.removeItem('cm.firstOpTutorial.done.v1');
      return localStorage.getItem(DONE_KEY) === '1';
    } catch {
      return false;
    }
  }
}
