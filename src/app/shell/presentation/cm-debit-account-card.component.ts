import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { ClientAccountView } from '../../core/accounts/client-account.model';
import type { FundingOption, FundingSelection } from '../../core/pay-method/pay-method.model';
import { CmFundingSourceComponent } from './cm-funding-source.component';

/**
 * Compat — délègue à `cm-funding-source` (mode SOURCE).
 * Préférer `cm-funding-source` dans le code neuf.
 */
@Component({
  selector: 'cm-debit-account-card',
  standalone: true,
  imports: [CmFundingSourceComponent],
  template: `
    <cm-funding-source
      role="SOURCE"
      [options]="fundingOptions"
      [selectedId]="account?.id ?? null"
      [label]="label"
      [emptyLabel]="emptyLabel"
      [fallbackIcon]="fallbackIcon"
      (selectionChange)="onSelection($event)"
    />
  `
})
export class CmDebitAccountCardComponent {
  @Input() account: ClientAccountView | null = null;
  @Input() accounts: ClientAccountView[] = [];
  @Input() label = 'Compte à débiter';
  @Input() emptyLabel = 'Aucun compte disponible';
  @Input() fallbackIcon = 'wallet-outline';

  @Output() readonly accountChange = new EventEmitter<string>();

  get fundingOptions(): FundingOption[] {
    return this.accounts.map((a) => ({
      id: a.id,
      providerCode: a.rail.trim().toUpperCase(),
      label: a.name,
      sub: a.sub,
      icon: a.icon,
      status: 'OK' as const,
      account: a
    }));
  }

  onSelection(sel: FundingSelection): void {
    if (sel.accountId) {
      this.accountChange.emit(sel.accountId);
    }
  }
}
