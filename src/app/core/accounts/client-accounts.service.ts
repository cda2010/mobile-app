import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  AccountAliasDto,
  Payment2ApiClient
} from '../api/payment2-api.client';
import { AuthService } from '../auth/auth.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { APP_EVENTS } from '../plugin/plugin.types';
import {
  toAccountView,
  type ClientAccount,
  type ClientAccountKind,
  type ClientAccountView
} from './client-account.model';

/**
 * Comptes du client — uniquement les alias PARTY de l'utilisateur connecté
 * (payment-alias), enrichis du téléphone Identity.
 *
 * Aucun seed statique : sans session / party / alias → liste vide.
 */
@Injectable({ providedIn: 'root' })
export class ClientAccountsService {
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly events = inject(EventBusService);

  private readonly source = signal<ClientAccount[]>([]);
  /** Username pour lequel `source` a été chargé (évite un load figé après échec). */
  private loadedForUsername: string | null = null;
  private inflight: Promise<void> | null = null;

  private readonly selectedId = signal<string | null>(null);

  readonly partyId = signal<string | null>(null);
  readonly directoryUserId = signal<string | null>(null);
  readonly partyMsisdn = signal<string | null>(null);
  readonly partyDisplayName = signal<string | null>(null);
  readonly offerServices = signal<Set<string> | null>(null);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly accounts = computed<ClientAccountView[]>(() => this.source().map(toAccountView));

  readonly debitable = computed<ClientAccountView[]>(() =>
    this.accounts().filter((a) => a.debitable)
  );

  readonly primary = computed<ClientAccountView | null>(() => {
    const all = this.accounts();
    return (
      all.find((a) => a.defaut && a.debitable) ??
      all.find((a) => a.defaut) ??
      this.debitable()[0] ??
      all[0] ??
      null
    );
  });

  readonly active = computed<ClientAccountView | null>(() => {
    const id = this.selectedId();
    return (id ? this.accounts().find((a) => a.id === id) : null) ?? this.primary();
  });

  readonly activeIndex = computed(() => {
    const id = this.active()?.id;
    const index = this.accounts().findIndex((a) => a.id === id);
    return index < 0 ? 0 : index;
  });

  readonly total = computed(() => this.accounts().reduce((sum, a) => sum + a.balance, 0));

  constructor() {
    this.events.ofType(APP_EVENTS.USER_LOGGED_IN).subscribe(() => {
      // Hors du tick Angular (évite NG0600 si l'événement part d'un effect).
      queueMicrotask(() => void this.reload());
    });
    this.events.ofType(APP_EVENTS.USER_LOGGED_OUT).subscribe(() => {
      queueMicrotask(() => this.clearAccounts());
    });
  }

  /**
   * Charge si nécessaire pour l'utilisateur enrollé courant.
   * Recharge si le username a changé ou si la liste est encore vide.
   */
  async load(): Promise<void> {
    const username = this.auth.enrolled()?.username?.trim() || null;
    if (!username) {
      this.clearAccounts('Utilisateur non connecté');
      return;
    }
    if (this.loadedForUsername === username && this.source().length > 0) {
      return;
    }
    await this.reload();
  }

  /**
   * Force le rechargement des alias PARTY de l'utilisateur enrollé.
   */
  async reload(): Promise<void> {
    if (this.inflight) {
      return this.inflight;
    }
    this.inflight = this.doReload().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  private async doReload(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const username = this.auth.enrolled()?.username?.trim();
      if (!username) {
        this.clearAccounts('Utilisateur non connecté');
        return;
      }

      const token = await this.auth.getAccessToken();
      if (!token) {
        this.clearAccounts('Session expirée — reconnectez-vous');
        return;
      }

      const user = await firstValueFrom(this.api.getIdentityUserByUsername(username));
      if (!user?.partyId) {
        this.clearAccounts(`Aucun profil Identity pour « ${username} »`);
        return;
      }

      this.partyId.set(user.partyId);
      this.directoryUserId.set(user.id);

      const [aliases, offer, party] = await Promise.all([
        firstValueFrom(this.api.listPartyAliases(user.partyId)),
        firstValueFrom(this.api.getUserOffer(user.id)),
        firstValueFrom(this.api.getIdentityParty(user.partyId))
      ]);

      const msisdn = normalizeMsisdn(party?.phone);
      this.partyMsisdn.set(msisdn);
      this.partyDisplayName.set(party?.displayName?.trim() || null);

      const mapped = (aliases || [])
        .filter((a) => a.active !== false)
        .filter((a) => (a.ownerKind || 'PARTY').toUpperCase() === 'PARTY')
        .filter((a) => !a.ownerId || a.ownerId === user.partyId)
        .map((a) => aliasToAccount(a, { msisdn, holder: party?.displayName ?? null }));

      await Promise.all(mapped.map((account) => this.fillBalance(account)));

      this.source.set(mapped);
      this.selectedId.update((id) =>
        id && mapped.some((a) => a.id === id) ? id : null
      );
      this.offerServices.set(
        offer
          ? new Set(
              (offer.services ?? [])
                .filter((s) => s.active !== false)
                .map((s) => s.serviceCode.toUpperCase())
            )
          : null
      );
      this.loadedForUsername = username;
      if (!mapped.length) {
        this.error.set('Aucun compte alias pour cet utilisateur');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Chargement des alias impossible';
      this.clearAccounts(msg);
    } finally {
      this.loading.set(false);
    }
  }

  private async fillBalance(account: ClientAccount): Promise<void> {
    if (!account.number || !account.rail) {
      return;
    }
    try {
      const body = await firstValueFrom(this.api.getAccountBalance(account.number, account.rail));
      const raw = body?.solde;
      const amount = typeof raw === 'number' ? raw : Number(String(raw ?? '').replace(',', '.'));
      if (Number.isFinite(amount)) {
        account.balance = amount;
      }
    } catch {
      account.balance = 0;
    }
  }

  private clearAccounts(reason?: string): void {
    this.source.set([]);
    this.selectedId.set(null);
    this.partyId.set(null);
    this.directoryUserId.set(null);
    this.partyMsisdn.set(null);
    this.partyDisplayName.set(null);
    this.offerServices.set(null);
    this.error.set(reason ?? null);
    this.loadedForUsername = null;
  }

  allowsService(code: string): boolean {
    const set = this.offerServices();
    if (set == null) return true;
    return set.has(code.toUpperCase());
  }

  append(account: ClientAccount): void {
    this.source.update((all) =>
      all.some((a) => a.id === account.id) ? all : [...all, account]
    );
  }

  /** Enregistre le compte par défaut dans payment-alias, puis l'utilise dans l'app. */
  async definirDefaut(id: string): Promise<void> {
    const account = this.accounts().find((a) => a.id === id);
    if (!account || account.defaut) {
      return;
    }
    await firstValueFrom(this.api.definirAliasDefaut(id));
    this.source.update((all) => all.map((a) => ({ ...a, defaut: a.id === id })));
    this.selectedId.set(id);
  }

  select(id: string): void {
    if (this.accounts().some((a) => a.id === id)) {
      this.selectedId.set(id);
    }
  }

  selectByIndex(index: number): void {
    const account = this.accounts()[index];
    if (account) {
      this.selectedId.set(account.id);
    }
  }

  byId(id: string): ClientAccountView | null {
    return this.accounts().find((a) => a.id === id) ?? null;
  }

  firstOfKind(kind: ClientAccountKind): ClientAccountView | null {
    return this.accounts().find((a) => a.kind === kind) ?? null;
  }

  atIndex(index: number): ClientAccountView | null {
    const all = this.accounts();
    return all[index] ?? all[0] ?? null;
  }

  get count(): number {
    return this.accounts().length;
  }

  debitableOnRail(rail?: string | null): ClientAccountView[] {
    const wanted = (rail || '').trim().toUpperCase();
    if (!wanted) {
      return this.debitable();
    }
    return this.debitable().filter((a) => a.rail.trim().toUpperCase() === wanted);
  }

  gatewaySourceDefaults(rail?: string | null): Record<string, string> {
    const candidates = this.debitableOnRail(rail);
    const active = this.active();
    const account =
      (active && candidates.some((a) => a.id === active.id) ? active : candidates[0]) ??
      this.primary();
    if (!account) {
      return {};
    }
    const defaults: Record<string, string> = {};
    if (account.number) defaults['sourceAccount'] = account.number;
    const phone = account.msisdn || this.partyMsisdn();
    if (phone) {
      defaults['msisdn'] = phone;
      defaults['phoneNumber'] = phone;
    }
    if (account.holder) defaults['accountName'] = account.holder;
    if (account.rail) defaults['sourceRail'] = account.rail;
    return defaults;
  }
}

function aliasToAccount(
  a: AccountAliasDto,
  party?: { msisdn: string | null; holder: string | null }
): ClientAccount {
  const type = (a.aliasType || '').toUpperCase();
  const kind: ClientAccountKind =
    type === 'WALLET' || type === 'PHONE'
      ? 'WALLET'
      : type === 'TILL'
        ? 'MERCHANT'
        : 'BANK';
  const rail = (a.providerCode || (kind === 'WALLET' ? '0011' : '0004'))
    .trim()
    .toUpperCase();
  const ref = a.externalRef || a.aliasCode;
  const msisdn =
    type === 'PHONE'
      ? normalizeMsisdn(ref)
      : kind === 'WALLET'
        ? party?.msisdn ?? null
        : null;
  return {
    id: a.id || a.aliasCode,
    name: a.label || a.aliasCode,
    kind,
    rail,
    number: kind === 'BANK' || kind === 'WALLET' ? ref.replace(/\s+/g, '') : undefined,
    msisdn: msisdn || undefined,
    holder: party?.holder || undefined,
    maskedNumber: maskRef(ref),
    description: `${a.aliasType} · ${a.aliasCode}`,
    balance: 0,
    currency: (a.currency || 'XOF').toUpperCase(),
    linked: true,
    debitable: kind === 'WALLET' || kind === 'BANK',
    defaut: a.parDefaut === true
  };
}

function normalizeMsisdn(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('226') && digits.length === 11) return digits;
  if (digits.length === 8) return `226${digits}`;
  return digits;
}

function maskRef(ref: string): string {
  const t = ref.trim();
  if (t.length <= 8) return t;
  return `${t.slice(0, 4)} ••• ${t.slice(-4)}`;
}
