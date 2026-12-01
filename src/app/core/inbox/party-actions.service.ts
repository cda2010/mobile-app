import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient, type PartyActionDto } from '../api/payment2-api.client';
import { ClientAccountsService } from '../accounts/client-accounts.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { APP_EVENTS } from '../plugin/plugin.types';

/**
 * Inbox « À faire » — lit les party_action d'identity pour la party connectée.
 */
@Injectable({ providedIn: 'root' })
export class PartyActionsService {
  private readonly api = inject(Payment2ApiClient);
  private readonly accounts = inject(ClientAccountsService);
  private readonly events = inject(EventBusService);

  private readonly items = signal<PartyActionDto[]>([]);
  private loadedForParty: string | null = null;
  private inflight: Promise<void> | null = null;

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly actions = computed(() => this.items());
  readonly count = computed(() => this.items().length);

  constructor() {
    this.events.ofType(APP_EVENTS.USER_LOGGED_IN).subscribe(() => {
      queueMicrotask(() => void this.reload());
    });
    this.events.ofType(APP_EVENTS.USER_LOGGED_OUT).subscribe(() => {
      queueMicrotask(() => this.clear());
    });
  }

  async ensureLoaded(): Promise<void> {
    const partyId = this.accounts.partyId();
    if (!partyId) {
      await this.accounts.load();
    }
    const id = this.accounts.partyId();
    if (!id) {
      this.clear();
      return;
    }
    if (this.loadedForParty === id && !this.inflight) {
      return;
    }
    await this.reload();
  }

  async reload(): Promise<void> {
    if (this.inflight) {
      return this.inflight;
    }
    this.inflight = this.doReload().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  async dismiss(actionId: string): Promise<void> {
    const partyId = this.accounts.partyId();
    if (!partyId || !actionId) {
      return;
    }
    await firstValueFrom(this.api.dismissPartyAction(partyId, actionId));
    this.items.update((list) => list.filter((a) => a.id !== actionId));
  }

  private async doReload(): Promise<void> {
    const partyId = this.accounts.partyId();
    if (!partyId) {
      await this.accounts.load().catch(() => undefined);
    }
    const id = this.accounts.partyId();
    if (!id) {
      this.clear();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const list = await firstValueFrom(this.api.listPartyActions(id));
      this.items.set(Array.isArray(list) ? list : []);
      this.loadedForParty = id;
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Inbox indisponible');
      this.items.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private clear(): void {
    this.items.set([]);
    this.loadedForParty = null;
    this.error.set(null);
  }
}
