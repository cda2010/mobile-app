import { Injectable, computed, signal } from '@angular/core';
import { INITIAL_AUTHS, type AuthStatus, type PendingAuth } from './data';

/** Authentifications 3DS en attente (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class Validation3dsService {
  private readonly listSignal = signal<PendingAuth[]>(
    INITIAL_AUTHS.map((a) => ({ ...a }))
  );
  private readonly selectedId = signal<string | null>(null);

  readonly list = this.listSignal.asReadonly();

  readonly pending = computed(() =>
    this.listSignal().filter((a) => a.status === 'PENDING')
  );

  readonly pendingCount = computed(() => this.pending().length);

  readonly selected = computed(() => {
    const list = this.listSignal();
    const id = this.selectedId();
    return list.find((a) => a.id === id) ?? null;
  });

  select(id: string | null): void {
    if (id == null) {
      this.selectedId.set(null);
      return;
    }
    if (this.listSignal().some((a) => a.id === id)) {
      this.selectedId.set(id);
    }
  }

  getById(id: string): PendingAuth | null {
    return this.listSignal().find((a) => a.id === id) ?? null;
  }

  setStatus(id: string, status: AuthStatus): PendingAuth | null {
    let updated: PendingAuth | null = null;
    this.listSignal.update((list) =>
      list.map((a) => {
        if (a.id !== id) return a;
        updated = { ...a, status };
        return updated;
      })
    );
    return updated;
  }

  approve(id: string): PendingAuth | null {
    const auth = this.getById(id);
    if (!auth || auth.status !== 'PENDING') return null;
    return this.setStatus(id, 'APPROVED');
  }

  decline(id: string): PendingAuth | null {
    const auth = this.getById(id);
    if (!auth || auth.status !== 'PENDING') return null;
    return this.setStatus(id, 'DECLINED');
  }
}
