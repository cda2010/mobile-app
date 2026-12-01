import { Component, EventEmitter, Input, Output } from '@angular/core';
import type { FundingSelection, PayMethodOption } from '../../core/pay-method/pay-method.model';
import { CmFundingSourceComponent } from './cm-funding-source.component';

/**
 * Compat — délègue à `cm-funding-source` (mode PAYER).
 * Préférer `cm-funding-source` dans le code neuf.
 */
@Component({
  selector: 'cm-pay-method-card',
  standalone: true,
  imports: [CmFundingSourceComponent],
  template: `
    <cm-funding-source
      role="PAYER"
      [options]="methods"
      [selectedId]="selectedCode"
      [label]="label"
      [emptyLabel]="emptyLabel"
      [fallbackIcon]="fallbackIcon"
      (selectionChange)="onSelection($event)"
    />
  `
})
export class CmPayMethodCardComponent {
  @Input() methods: PayMethodOption[] = [];
  @Input() selectedCode: string | null = null;
  @Input() label = 'Payer avec';
  @Input() emptyLabel = 'Aucun moyen disponible';
  @Input() fallbackIcon = 'wallet-outline';

  @Output() readonly methodChange = new EventEmitter<string>();

  onSelection(sel: FundingSelection): void {
    this.methodChange.emit(sel.providerCode);
  }
}
