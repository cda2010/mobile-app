import { Injectable, inject } from '@angular/core';
import type { ClientAccountView } from '../accounts/client-account.model';
import { ClientAccountsService } from '../accounts/client-accounts.service';
import type {
  FundingOption,
  FundingRole,
  FundingSelection,
  ResolveFundingInput,
  ResolvePayMethodsInput
} from './pay-method.model';

const LAST_USED_KEY = 'cm.payMethod.lastUsedRail';

/**
 * Source de fonds : intersection comptes client × participants casting.
 * SOURCE (transfert, cash out) ou PAYER (facture, checkout, tontine).
 */
@Injectable({ providedIn: 'root' })
export class PayMethodResolverService {
  private readonly clientAccounts = inject(ClientAccountsService);

  lastUsedRail(): string | null {
    try {
      const v = localStorage.getItem(LAST_USED_KEY);
      return v ? v.trim().toUpperCase() : null;
    } catch {
      return null;
    }
  }

  remember(providerCode: string): void {
    const code = providerCode.trim().toUpperCase();
    if (!code) return;
    try {
      localStorage.setItem(LAST_USED_KEY, code);
    } catch {
      /* private mode */
    }
  }

  /**
   * Résolution unifiée. SOURCE et PAYER → une option par compte éligible
   * (plusieurs wallets du même rail restent choisissables).
   */
  resolveFunding(input: ResolveFundingInput): FundingOption[] {
    const role: FundingRole = input.role || 'PAYER';
    if (role === 'SOURCE') {
      return this.resolveSource(input);
    }
    return this.resolvePayer(input);
  }

  /** @deprecated Prefer resolveFunding({ role: 'PAYER', ... }). */
  resolve(input: ResolvePayMethodsInput): FundingOption[] {
    return this.resolveFunding({ ...input, role: 'PAYER' });
  }

  prefer(
    options: FundingOption[],
    input?: Partial<ResolveFundingInput>
  ): string | null {
    if (!options.length) return null;
    const selectable = options.filter((o) => o.status !== 'UNLINKED');
    const pool = selectable.length ? selectable : options;

    const last = (input?.lastUsedRail || this.lastUsedRail() || '').trim().toUpperCase();
    if (last) {
      const hit = pool.find((o) => o.providerCode === last && o.status === 'OK');
      if (hit) return hit.id;
    }

    const activeRail = (input?.activeRail || this.clientAccounts.active()?.rail || '')
      .trim()
      .toUpperCase();
    const activeId = this.clientAccounts.active()?.id;
    if (activeId) {
      const byAccount = pool.find((o) => o.account?.id === activeId && o.status === 'OK');
      if (byAccount) return byAccount.id;
    }
    if (activeRail) {
      const hit = pool.find((o) => o.providerCode === activeRail && o.status === 'OK');
      if (hit) return hit.id;
    }

    const casting = pool.find((o) => o.castingDefault && o.status === 'OK');
    if (casting) return casting.id;

    const ok = pool.find((o) => o.status === 'OK');
    return ok?.id ?? pool[0]?.id ?? null;
  }

  /** Préfère le providerCode (compat payProvider). */
  preferProviderCode(
    options: FundingOption[],
    input?: Partial<ResolveFundingInput>
  ): string | null {
    const id = this.prefer(options, input);
    return options.find((o) => o.id === id)?.providerCode ?? null;
  }

  selectionFromOption(option: FundingOption | null | undefined): FundingSelection | null {
    if (!option) return null;
    const rail = option.providerCode.trim().toUpperCase();
    return {
      accountId: option.account?.id,
      providerCode: rail,
      rail
    };
  }

  /**
   * Comptes débitables pour un casting SOURCE.
   * Si le filtre laisse ≤1 compte alors que le client en a plusieurs, élargit.
   */
  eligibleDebitAccounts(
    sourceRails: string[],
    accounts?: ClientAccountView[]
  ): ClientAccountView[] {
    const all = accounts?.length ? accounts : this.clientAccounts.debitable();
    const rails = sourceRails.map((r) => r.trim().toUpperCase()).filter(Boolean);
    if (!rails.length) return all;
    const filtered = all.filter((a) => rails.includes(a.rail.trim().toUpperCase()));
    return filtered.length > 1 ? filtered : all;
  }

  /** Options SOURCE à partir d’une liste de comptes (intro transfert). */
  optionsFromAccounts(
    accounts: ClientAccountView[],
    amount?: number | null
  ): FundingOption[] {
    return this.resolveSource({
      role: 'SOURCE',
      accounts,
      amount,
      requireLinkedAccount: true
    });
  }

  private resolveSource(input: ResolveFundingInput): FundingOption[] {
    const amount = positiveAmount(input.amount);
    const rails = (input.participants || [])
      .map((p) => String(p.code || '').trim().toUpperCase())
      .filter(Boolean);
    const accounts = this.eligibleDebitAccounts(
      rails,
      input.accounts?.length ? input.accounts : undefined
    );

    const options: FundingOption[] = accounts.map((account) => {
      const rail = account.rail.trim().toUpperCase();
      let status: FundingOption['status'] = 'OK';
      // Solde 0 = inconnu (alias sans balance API) → ne pas bloquer le débit.
      if (amount != null && account.balance > 0 && account.balance < amount) {
        status = 'INSUFFICIENT';
      }
      const participant = (input.participants || []).find(
        (p) => String(p.code || '').trim().toUpperCase() === rail
      );
      return {
        id: account.id,
        providerCode: rail,
        label: account.name,
        sub: account.sub,
        icon: account.icon || participant?.icon || 'wallet-outline',
        status,
        account,
        castingDefault: !!participant?.castingDefault
      };
    });

    return this.sort(options, input);
  }

  private resolvePayer(input: ResolveFundingInput): FundingOption[] {
    const amount = positiveAmount(input.amount);
    const requireLinked = input.requireLinkedAccount !== false;
    const accounts = input.accounts?.length
      ? input.accounts
      : this.clientAccounts.debitable();
    const participants = input.participants || [];

    const options: FundingOption[] = [];
    const seen = new Set<string>();
    for (const p of participants) {
      const code = String(p.code || '').trim().toUpperCase();
      if (!code) continue;
      const onRail = accounts.filter((a) => a.rail.trim().toUpperCase() === code);
      if (!onRail.length) {
        if (requireLinked || seen.has(code)) continue;
        seen.add(code);
        options.push({
          id: code,
          providerCode: code,
          label: p.label || code,
          sub: p.sub || 'Non lié',
          icon: p.icon || 'wallet-outline',
          status: 'UNLINKED',
          castingDefault: !!p.castingDefault
        });
        continue;
      }
      for (const account of onRail) {
        if (seen.has(account.id)) continue;
        seen.add(account.id);
        let status: FundingOption['status'] = 'OK';
        if (amount != null && account.balance > 0 && account.balance < amount) {
          status = 'INSUFFICIENT';
        }
        options.push({
          id: account.id,
          providerCode: code,
          label: account.name,
          sub: account.sub,
          icon: account.icon || p.icon || 'wallet-outline',
          status,
          account,
          castingDefault: !!p.castingDefault
        });
      }
    }

    const linked = options.filter((o) => o.account);
    if (linked.length <= 1 && accounts.length > 1) {
      for (const account of accounts) {
        if (seen.has(account.id)) continue;
        seen.add(account.id);
        const rail = account.rail.trim().toUpperCase();
        let status: FundingOption['status'] = 'OK';
        if (amount != null && account.balance > 0 && account.balance < amount) {
          status = 'INSUFFICIENT';
        }
        options.push({
          id: account.id,
          providerCode: rail,
          label: account.name,
          sub: account.sub,
          icon: account.icon || 'wallet-outline',
          status,
          account
        });
      }
    }

    return this.sort(options, input);
  }

  private sort(
    options: FundingOption[],
    input: Partial<ResolveFundingInput>
  ): FundingOption[] {
    const preferredId = this.prefer(options, input);
    const rank = (o: FundingOption): number => {
      if (o.status === 'OK' && o.id === preferredId) return 0;
      if (o.status === 'OK') return 1;
      if (o.status === 'INSUFFICIENT') return 2;
      return 3;
    };
    return [...options].sort((a, b) => rank(a) - rank(b));
  }
}

function positiveAmount(amount?: number | null): number | null {
  return typeof amount === 'number' && Number.isFinite(amount) && amount > 0
    ? amount
    : null;
}
