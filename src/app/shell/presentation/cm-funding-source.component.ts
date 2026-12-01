import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { AlertController, IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../core/coris-data/format';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type {
  FundingOption,
  FundingRole,
  FundingSelection
} from '../../core/pay-method/pay-method.model';

/**
 * Source de fonds réutilisable — facture, cash out, transfert, tontine…
 * Carte + « Changer » ; émet rail + compte pour le parcours provider.
 */
@Component({
  selector: 'cm-funding-source',
  standalone: true,
  imports: [IonicModule, TranslatePipe],
  template: `
    <label class="cm-field-label">{{ resolvedLabel | t }}</label>
    <button
      type="button"
      class="cm-funding-card cm-debit-card cm-card"
      [class.insufficient]="selected?.status === 'INSUFFICIENT'"
      [disabled]="!canChange"
      (click)="openPicker()"
    >
      <span class="cm-funding-icon">
        <ion-icon [name]="selected?.icon || fallbackIcon" />
      </span>
      <span class="cm-funding-text">
        <strong>{{ selected?.label || (emptyLabel | t) }}</strong>
        <small>{{ selectedSub }}</small>
      </span>
      @if (canChange) {
        <span class="cm-funding-change">{{ 'Changer' | t }}</span>
      }
    </button>
  `,
  styles: `
    :host { display: block; }
    .cm-funding-card {
      display: flex;
      align-items: center;
      gap: 0.8rem;
      width: 100%;
      margin-bottom: 1.25rem;
      padding: 0.85rem 1rem;
      text-align: left;
      cursor: pointer;
      border: 1.5px solid transparent;
      font-family: inherit;
    }
    .cm-funding-card:disabled {
      cursor: default;
    }
    .cm-funding-card.insufficient {
      border-color: color-mix(in srgb, var(--ion-color-warning, #f5a623) 45%, transparent);
    }
    .cm-funding-change {
      margin-left: auto;
      flex-shrink: 0;
      font-size: 0.78rem;
      font-weight: 800;
      color: var(--cm-blue, #009fe3);
    }
    .cm-funding-icon {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      flex-shrink: 0;
      border-radius: 12px;
      background: var(--cm-line-soft);
      color: var(--cm-link);
      font-size: 1.2rem;
    }
    .cm-funding-text {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      min-width: 0;
    }
    .cm-funding-text strong {
      font-size: 0.95rem;
      font-weight: 800;
      color: var(--cm-ink);
    }
    .cm-funding-text small {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--cm-ink-soft);
    }
  `
})
export class CmFundingSourceComponent {
  private readonly alerts = inject(AlertController);
  private readonly i18n = inject(I18nService);

  @Input() role: FundingRole = 'SOURCE';
  @Input() options: FundingOption[] = [];
  /** Sélection courante : id d’option (accountId ou providerCode). */
  @Input() selectedId: string | null = null;
  @Input() label = '';
  @Input() emptyLabel = 'Aucun moyen disponible';
  @Input() fallbackIcon = 'wallet-outline';

  @Output() readonly selectionChange = new EventEmitter<FundingSelection>();

  get resolvedLabel(): string {
    if (this.label) return this.label;
    return this.role === 'PAYER' ? 'Payer avec' : 'Compte à débiter';
  }

  get selected(): FundingOption | null {
    const id = (this.selectedId || '').trim();
    if (id) {
      const hit =
        this.options.find((o) => o.id === id) ||
        this.options.find((o) => o.providerCode === id.toUpperCase()) ||
        this.options.find((o) => o.account?.id === id);
      if (hit) return hit;
    }
    return this.options.find((o) => o.status === 'OK') ?? this.options[0] ?? null;
  }

  get canChange(): boolean {
    return this.options.filter((o) => o.status !== 'UNLINKED').length > 1;
  }

  get selectedSub(): string {
    const m = this.selected;
    if (!m) return '';
    if (m.status === 'INSUFFICIENT' && m.account) {
      return `${this.i18n.t('Solde insuffisant')} · ${formatFcfa(m.account.amount)}`;
    }
    if (m.account) {
      const base = m.account.sub || m.sub || '';
      return `${base} · ${formatFcfa(m.account.amount)}`.replace(/^ · /, '');
    }
    return m.sub || '';
  }

  async openPicker(): Promise<void> {
    if (!this.canChange) return;

    const selectable = this.options.filter((o) => o.status !== 'UNLINKED');
    const current = this.selected?.id;
    const alert = await this.alerts.create({
      header: this.i18n.t(this.resolvedLabel),
      inputs: selectable.map((m) => {
        const bal = m.account ? ` · ${formatFcfa(m.account.amount)}` : '';
        const warn =
          m.status === 'INSUFFICIENT' ? ` (${this.i18n.t('Solde insuffisant')})` : '';
        return {
          type: 'radio' as const,
          label: `${m.label}${bal}${warn}`,
          value: m.id,
          checked: m.id === current
        };
      }),
      buttons: [
        { text: this.i18n.t('Annuler'), role: 'cancel' },
        { text: this.i18n.t('Choisir'), role: 'confirm' }
      ]
    });
    await alert.present();

    const { role, data } = await alert.onDidDismiss<{ values?: string }>();
    const chosenId = data?.values;
    if (role !== 'confirm' || !chosenId || chosenId === current) return;
    const option = this.options.find((o) => o.id === chosenId);
    if (!option) return;
    const rail = option.providerCode.trim().toUpperCase();
    this.selectionChange.emit({
      accountId: option.account?.id,
      providerCode: rail,
      rail
    });
  }
}
