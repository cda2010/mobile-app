import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { Subscription, debounceTime, merge } from 'rxjs';
import { map } from 'rxjs/operators';
import { ClientAccountsService } from '../../core/accounts/client-accounts.service';
import { Payment2ApiClient } from '../../core/api/payment2-api.client';
import { formatAmount, formatAmountInput, parseAmount } from '../../core/coris-data/format';
import { JourneyField } from '../models/payment.models';
import { DynamicFormService } from '../../core/journey/dynamic-form.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { CmShortcutSlideComponent } from '../../shell/presentation/cm-shortcut-slide.component';
import { CmAmountSlideComponent } from '../../shell/presentation/cm-amount-slide.component';
import type { CatalogItem } from '../../shell/presentation/display-kind';
import {
  buildDataSourceQuery,
  dependsOnList,
  isShowWhenVisible,
  parentsReady
} from '../formio/rf-datasource.util';

/** Icônes des rails wallet / banque (facture, carnet, …). */
const PAY_PROVIDER_ICONS: Record<string, string> = {
  ORANGE_MONEY: 'phone-portrait-outline',
  WAVE: 'water-outline',
  CORIS_MONEY: 'wallet-outline',
  MOOV_MONEY: 'phone-portrait-outline',
  FREE_MONEY: 'phone-portrait-outline',
  CORIS_BANK: 'business-outline',
  BANK: 'business-outline'
};

@Component({
  selector: 'p2-dynamic-form',
  standalone: true,
  imports: [
    IonicModule,
    ReactiveFormsModule,
    TranslatePipe,
    CmShortcutSlideComponent,
    CmAmountSlideComponent
  ],
  template: `
    <form class="dyn-form" [formGroup]="form" (ngSubmit)="submit()">
      @for (field of visibleFields; track field.code) {
        @if (suppressSourceAccountUi && isSourceAccountField(field.code)) {
          <!-- Piloté par cm-funding-source (SOURCE). -->
        } @else if (isNoiseField(field.code)) {
          <!-- Champ technique (ex. currency) : valeur gardée, UI masquée. -->
        } @else if (field.type === 'MONEY' && heroAmount) {
          <div class="field-block amount-block">
            <div class="label">{{ field.label | t }}{{ field.required ? ' *' : '' }}</div>
            <div class="field hero-field">
              <ion-icon name="cash-outline" />
              <ion-input
                [formControlName]="field.code"
                type="text"
                inputmode="numeric"
                placeholder="0"
                (ionInput)="onMoneyInput(field.code, $event)"
              />
              <span class="currency">FCFA</span>
            </div>
            @if (chipsFor(field).length) {
              <cm-amount-slide
                [amounts]="chipsFor(field)"
                [selected]="parseMoney(field.code)"
                [label]="'Montants suggérés'"
                format="amount"
                (select)="setChip(field.code, $event)"
              />
            }
          </div>
        } @else if (field.type === 'SELECT') {
          @if (field.code === 'billReference' && (field.options?.length ?? 0) > 0) {
            <div class="field-block">
              <div class="label">{{ field.label | t }}{{ field.required ? ' *' : '' }}</div>
              <div class="bill-list" role="listbox">
                @for (opt of field.options; track opt.value) {
                  <button
                    type="button"
                    class="bill-card"
                    role="option"
                    [class.selected]="form.get(field.code)?.value === opt.value"
                    (click)="selectBillOption(field.code, opt.value)"
                  >
                    <div class="bill-card-main">{{ opt.label | t }}</div>
                    <div class="bill-card-ref">{{ opt.value }}</div>
                    <ion-icon class="bill-check" name="checkmark-circle" />
                  </button>
                }
              </div>
            </div>
          } @else if (field.code === 'payProvider' && !suppressPayProviderUi && (field.options?.length ?? 0) > 0) {
            <div class="field-block">
              <cm-shortcut-slide
                [title]="field.label"
                [items]="payProviderItems(field)"
                [selectedId]="form.get(field.code)?.value || null"
                (select)="selectPayProvider($event.id)"
              />
            </div>
          } @else if (field.code === 'payProvider' && suppressPayProviderUi) {
            <!-- Piloté par cm-funding-source / présentation produit. -->
          } @else if (field.code === 'destinationProvider' && (field.options?.length ?? 0) > 0) {
            <div class="field-block">
              <cm-shortcut-slide
                [title]="field.label"
                [items]="payProviderItems(field)"
                [selectedId]="form.get(field.code)?.value || null"
                (select)="selectDestinationProvider($event.id)"
              />
            </div>
          } @else if (useOptionChips(field)) {
            <div class="field-block">
              <div class="label">{{ field.label | t }}{{ field.required ? ' *' : '' }}</div>
              <div class="opt-chip-row" role="listbox">
                @for (opt of field.options || []; track opt.value) {
                  <button
                    type="button"
                    class="opt-chip"
                    role="option"
                    [class.on]="form.get(field.code)?.value === opt.value"
                    (click)="selectOption(field.code, opt.value)"
                  >
                    {{ opt.label | t }}
                  </button>
                }
              </div>
            </div>
          } @else {
            <div class="field-block">
              <div class="label">{{ field.label | t }}{{ field.required ? ' *' : '' }}</div>
              <div class="field">
                <ion-icon [name]="fieldIcon(field)" />
                <ion-select
                  [formControlName]="field.code"
                  interface="action-sheet"
                  [placeholder]="field.placeholder ? (field.placeholder | t) : ('Choisir' | t)"
                  cancelText="Annuler"
                >
                  @for (opt of field.options || []; track opt.value) {
                    <ion-select-option [value]="opt.value">{{ opt.label | t }}</ion-select-option>
                  }
                </ion-select>
              </div>
            </div>
          }
        } @else if (field.type === 'CHECKBOX') {
          <div class="field-block">
            <label class="check-row">
              <ion-checkbox [formControlName]="field.code" labelPlacement="end" justify="start">
                {{ field.label | t }}{{ field.required ? ' *' : '' }}
              </ion-checkbox>
            </label>
          </div>
        } @else {
          <div class="field-block">
            <div class="label">{{ field.label | t }}{{ field.required ? ' *' : '' }}</div>
            <div class="field" [class.money]="field.type === 'MONEY'">
              <ion-icon [name]="fieldIcon(field)" />
              <ion-input
                [formControlName]="field.code"
                [type]="inputType(field)"
                [placeholder]="field.placeholder ? (field.placeholder | t) : ''"
                [inputmode]="field.type === 'MONEY' || field.type === 'NUMBER' || field.type === 'PHONE' ? 'numeric' : 'text'"
                (ionInput)="onFieldInput(field, $event)"
              />
              @if (field.type === 'MONEY') {
                <span class="currency">FCFA</span>
              }
            </div>
            @if ((field.type === 'MONEY' || field.code === 'amount') && chipsFor(field).length) {
              <cm-amount-slide
                [amounts]="chipsFor(field)"
                [selected]="parseMoney(field.code)"
                [label]="'Montants suggérés'"
                format="amount"
                (select)="setChip(field.code, $event)"
              />
            }
          </div>
        }
      }

      <button
        type="submit"
        class="cta"
        [disabled]="form.invalid"
      >
        {{ (submitLabel || 'Continuer') | t }}
      </button>
    </form>
  `,
  styles: `
    :host { display: block; }

    .dyn-form {
      display: flex;
      flex-direction: column;
    }

    .field-block {
      margin-bottom: 0.15rem;
    }
    .field-block.amount-block {
      margin-bottom: 0.35rem;
    }

    /* Chrome meal-ticket-add */
    .label {
      margin: 0.85rem 0 0.55rem;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--cm-label, #8b9ba7);
    }

    .field {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      padding: 0.35rem 0.9rem;
      min-height: 52px;
      border-radius: 14px;
      background: #fff;
      border: 1px solid var(--cm-line, #e3edf4);
    }
    .field:focus-within {
      border-color: rgba(0, 159, 227, 0.55);
      box-shadow: 0 0 0 3px rgba(0, 159, 227, 0.1);
    }
    .field > ion-icon {
      color: var(--cm-faint, #7c8b96);
      font-size: 1.2rem;
      flex: none;
    }
    .field ion-input,
    .field ion-select {
      flex: 1;
      width: 100%;
      min-width: 0;
      --padding-start: 0;
      --padding-end: 0;
      --padding-top: 0;
      --padding-bottom: 0;
      --highlight-color-focused: transparent;
      --highlight-color-valid: transparent;
      --highlight-color-invalid: transparent;
      --background: transparent;
      font-size: 0.95rem;
      font-weight: 700;
      color: var(--cm-ink, #06283a);
    }
    .field ion-select {
      min-height: 40px;
    }
    .field.money ion-input {
      font-variant-numeric: tabular-nums;
      font-weight: 800;
    }
    .currency {
      flex: none;
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--cm-faint, #7c8b96);
    }

    .hero-field {
      min-height: 64px;
    }
    .hero-field ion-input {
      font-size: 1.45rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      font-variant-numeric: tabular-nums;
    }

    /* SELECT existants — inchangés structurellement */
    .opt-chip-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }
    .opt-chip {
      min-height: 44px;
      padding: 0.55rem 1rem;
      border-radius: 14px;
      border: 1.5px solid var(--cm-line, #e3edf4);
      background: #fff;
      color: var(--cm-ink, #06283a);
      font-family: inherit;
      font-size: 0.88rem;
      font-weight: 750;
      cursor: pointer;
    }
    .opt-chip.on {
      border-color: var(--cm-blue, #009fe3);
      background: var(--cm-blue, #009fe3);
      color: var(--cm-on-blue, #fff);
    }

    .bill-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .bill-card {
      position: relative;
      text-align: left;
      border: 1px solid var(--cm-line, #e3edf4);
      border-radius: 14px;
      padding: 0.9rem 2.5rem 0.9rem 0.95rem;
      background: #fff;
      cursor: pointer;
      font-family: inherit;
    }
    .bill-card.selected {
      border-color: var(--cm-blue, #009fe3);
      background: var(--cm-canvas, #f2f8fc);
    }
    .bill-card-main {
      font-weight: 700;
      font-size: 0.92rem;
      color: var(--cm-ink, #06283a);
    }
    .bill-card-ref {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.72rem;
      color: var(--cm-label, #8b9ba7);
      margin-top: 0.15rem;
    }
    .bill-check {
      position: absolute;
      right: 0.9rem;
      top: 50%;
      transform: translateY(-50%);
      font-size: 1.25rem;
      color: var(--cm-mint, #0e8f63);
      opacity: 0;
    }
    .bill-card.selected .bill-check { opacity: 1; }

    .check-row {
      display: block;
      margin: 0.85rem 0 0.35rem;
      padding: 0.9rem 0.95rem;
      border-radius: 14px;
      border: 1px solid var(--cm-line, #e3edf4);
      background: #fff;
    }
    .check-row ion-checkbox {
      --size: 1.2rem;
      --checkbox-background-checked: var(--cm-blue, #009fe3);
      --border-color-checked: var(--cm-blue, #009fe3);
      font-size: 0.92rem;
      font-weight: 700;
      color: var(--cm-ink);
      white-space: normal;
      align-items: flex-start;
    }

    :host button.cta {
      display: block;
      width: 100%;
      height: 56px;
      margin-top: 1.25rem;
      padding: 0;
      border: 0;
      border-radius: 16px;
      background: var(--cm-blue, #009fe3) !important;
      color: var(--cm-on-blue, #ffffff) !important;
      font-family: inherit;
      font-size: 1.05rem;
      font-weight: 800;
      letter-spacing: -0.01em;
      line-height: 56px;
      text-align: center;
      cursor: pointer;
      -webkit-appearance: none;
      appearance: none;
    }
    :host button.cta:disabled {
      background: var(--cm-line, #e3edf4) !important;
      color: var(--cm-faint, #7c8b96) !important;
      cursor: default;
    }
  `
})
export class P2DynamicFormComponent implements OnChanges, OnDestroy {
  private readonly forms = inject(DynamicFormService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private readonly api = inject(Payment2ApiClient);

  @Input({ required: true }) fields: JourneyField[] = [];
  @Input() initial: Record<string, unknown> = {};
  @Input() chips: number[] = [];
  /** Cash App–style giant amount when a single MONEY field is shown. */
  @Input() heroAmount = false;
  /** Libellé CTA (ex. action gateway « Continuer »). */
  @Input() submitLabel = '';
  /**
   * Quand true, le champ `payProvider` reste dans le FormGroup (validation) mais
   * n'est pas rendu : la présentation produit (`cm-catalog-sections`) le pilote.
   */
  @Input() suppressPayProviderUi = false;
  /**
   * Masque sourceAccount / msisdn / phoneNumber / sourceRail : pilotés par
   * `cm-funding-source` (cash out, transfert mid-flow).
   */
  @Input() suppressSourceAccountUi = false;
  /** Produit catalogue courant — transmis aux data-sources. */
  @Input() productCode: string | null = null;
  @Output() readonly submitted = new EventEmitter<Record<string, unknown>>();

  form: FormGroup = this.forms.build([]);
  visibleFields: JourneyField[] = [];
  private fieldSignature = '';
  private formSub?: Subscription;
  private fetchSubs: Subscription[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fields']) {
      const nextSig = this.signature(this.fields);
      if (nextSig !== this.fieldSignature) {
        this.fieldSignature = nextSig;
        this.rebuildForm();
      } else {
        this.refreshVisibility();
      }
    } else if (changes['initial'] && this.form.pristine) {
      this.form.patchValue(this.formatInitialMoney(this.initial || {}));
      this.prefillNoiseDefaults();
      this.prefillPayProviderFromActiveAccount();
      this.prefillSourceFromActiveAccount();
      this.refreshVisibility();
      this.refreshAllDependentSources();
    } else if (changes['suppressSourceAccountUi'] && this.suppressSourceAccountUi) {
      this.prefillSourceFromActiveAccount();
    }
  }

  ngOnDestroy(): void {
    this.formSub?.unsubscribe();
    this.fetchSubs.forEach((s) => s.unsubscribe());
  }

  private rebuildForm(): void {
    this.formSub?.unsubscribe();
    this.fetchSubs.forEach((s) => s.unsubscribe());
    this.fetchSubs = [];
    this.form = this.forms.build(this.fields);
    this.form.patchValue(this.formatInitialMoney(this.initial || {}));
    this.prefillNoiseDefaults();
    this.prefillPayProviderFromActiveAccount();
    this.prefillSourceFromActiveAccount();
    this.refreshVisibility();
    this.wireReactions();
    this.refreshAllDependentSources();
  }

  private wireReactions(): void {
    const keys = Object.keys(this.form.controls);
    if (!keys.length) return;
    this.formSub = merge(
      ...keys.map((name) => this.form.get(name)!.valueChanges.pipe(map((value) => ({ name, value }))))
    )
      .pipe(debounceTime(120))
      .subscribe((changed) => {
        this.refreshVisibility();
        this.refreshDependentsOf(changed.name);
      });
  }

  private refreshVisibility(): void {
    const data = this.form.getRawValue() as Record<string, unknown>;
    this.visibleFields = this.fields.filter((f) => isShowWhenVisible(f.showWhen, data));
    // Les champs masqués (rfShowWhen) ne doivent pas bloquer le submit.
    for (const f of this.fields) {
      const ctrl = this.form.get(f.code);
      if (!ctrl) continue;
      const visible = this.visibleFields.some((v) => v.code === f.code);
      if (visible) {
        this.forms.applyValidators(ctrl, f);
      } else {
        ctrl.clearValidators();
        ctrl.updateValueAndValidity({ emitEvent: false });
      }
    }
  }

  private refreshAllDependentSources(): void {
    for (const field of this.fields) {
      if (field.rfDataSource && dependsOnList(field.rfDataSource).length) {
        this.fetchOptionsFor(field);
      }
    }
  }

  private refreshDependentsOf(changedField: string): void {
    for (const field of this.fields) {
      const deps = field.rfDataSource ? dependsOnList(field.rfDataSource) : [];
      if (!deps.includes(changedField)) continue;
      this.form.get(field.code)?.setValue('', { emitEvent: false });
      this.fetchOptionsFor(field);
    }
  }

  private fetchOptionsFor(field: JourneyField): void {
    const rf = field.rfDataSource;
    if (!rf) return;
    const data = this.form.getRawValue() as Record<string, unknown>;
    if (!parentsReady(rf, data)) {
      field.options = [];
      return;
    }
    const query = buildDataSourceQuery(rf, data);
    if (this.productCode?.trim() && !query['productCode']) {
      query['productCode'] = this.productCode.trim();
    }
    const sub = this.api.resolveDataSource(rf.code, query).subscribe({
      next: (resp) => {
        field.options = (resp.items ?? []).map((it) => ({
          label: it.label || it.id,
          value: String(it.value ?? it.id)
        }));
      },
      error: () => {
        field.options = [];
      }
    });
    this.fetchSubs.push(sub);
  }

  /** Champs pilotés par `cm-funding-source` (émetteur), pas le tél. destinataire. */
  isSourceAccountField(code: string): boolean {
    return ['sourceAccount', 'msisdn', 'sourceRail'].includes(code);
  }

  /** Champs techniques du schéma Form.io : présents pour le submit, pas à l’écran. */
  isNoiseField(code: string): boolean {
    return ['currency', 'destRail', 'serviceType', 'catalogServiceCode'].includes(code);
  }

  /** Petites listes → chips (plus lisible qu’un action-sheet). */
  useOptionChips(field: JourneyField): boolean {
    const n = field.options?.length ?? 0;
    return n > 0 && n <= 8;
  }

  selectOption(code: string, value: string): void {
    this.form.get(code)?.setValue(value);
    this.form.get(code)?.markAsDirty();
    this.form.get(code)?.markAsTouched();
  }

  hasValue(code: string): boolean {
    const v = this.form.get(code)?.value;
    return v != null && String(v).trim() !== '';
  }

  fieldIcon(field: JourneyField): string {
    const code = String(field.code || '').toLowerCase();
    if (code.includes('phone') || code.includes('msisdn') || field.type === 'PHONE') {
      return 'call-outline';
    }
    if (field.type === 'EMAIL' || code.includes('email') || code.includes('mail')) {
      return 'mail-outline';
    }
    if (field.type === 'DATE' || code.includes('date')) {
      return 'calendar-outline';
    }
    if (field.type === 'MONEY' || field.type === 'NUMBER' || code.includes('amount')) {
      return 'cash-outline';
    }
    if (field.type === 'SELECT' || code.includes('rail') || code.includes('provider')) {
      return 'grid-outline';
    }
    if (code.includes('account') || code.includes('iban') || code.includes('bic')) {
      return 'card-outline';
    }
    if (code.includes('name') || code.includes('beneficiar')) {
      return 'person-outline';
    }
    if (code.includes('ref') || code.includes('reference')) {
      return 'barcode-outline';
    }
    if (code.includes('otp') || code.includes('pin') || code.includes('password')) {
      return 'key-outline';
    }
    if (code.includes('country') || code.includes('city')) {
      return 'globe-outline';
    }
    return 'create-outline';
  }

  private signature(fields: JourneyField[]): string {
    return (fields || [])
      .map((f) => `${f.code}:${f.type}:${f.required ? 1 : 0}:${(f.options || []).map((o) => o.value).join('|')}`)
      .join(',');
  }

  /**
   * Écrase des champs depuis l'app — un changement de compte à débiter, par
   * exemple. Contrairement à `initial`, s'applique même sur un formulaire déjà
   * touché : le choix du client est plus récent que sa saisie.
   */
  applyValues(values: Record<string, unknown>): void {
    const known = Object.fromEntries(
      Object.entries(values || {}).filter(([code]) => !!this.form.get(code))
    );
    if (Object.keys(known).length) {
      this.form.patchValue(this.formatInitialMoney(known));
    }
  }

  setChip(code: string, value: number): void {
    this.form.get(code)?.setValue(formatAmount(value));
    this.form.get(code)?.markAsDirty();
  }

  /** Chips du champ Form.io, sinon chips passés par le parent (écran gateway). */
  chipsFor(field: JourneyField): number[] {
    if (Array.isArray(field.amountChips) && field.amountChips.length) {
      return field.amountChips;
    }
    return this.chips?.length ? this.chips : [];
  }

  /** Montant numérique courant (pour sélection dans cm-amount-slide). */
  parseMoney(code: string): number | null {
    const n = parseAmount(this.form.get(code)?.value);
    return Number.isFinite(n) ? n : null;
  }

  onMoneyInput(code: string, event: Event | CustomEvent): void {
    const detail = (event as CustomEvent)?.detail as { value?: string } | undefined;
    const raw =
      detail?.value ??
      (event.target as HTMLInputElement | null)?.value ??
      String(this.form.get(code)?.value ?? '');
    const formatted = formatAmountInput(String(raw));
    const ctrl = this.form.get(code);
    if (!ctrl) return;
    if (ctrl.value !== formatted) {
      ctrl.setValue(formatted, { emitEvent: false });
    }
    ctrl.markAsDirty();
    ctrl.updateValueAndValidity({ emitEvent: false });
  }

  onFieldInput(field: JourneyField, event: Event | CustomEvent): void {
    if (field.type === 'MONEY') {
      this.onMoneyInput(field.code, event);
    }
  }

  /** Convertit les montants numériques initiaux en affichage « 10 000 ». */
  private formatInitialMoney(values: Record<string, unknown>): Record<string, unknown> {
    const out = { ...values };
    for (const f of this.fields) {
      if (f.type !== 'MONEY') continue;
      if (!(f.code in out) || out[f.code] == null || out[f.code] === '') continue;
      const n = parseAmount(out[f.code]);
      out[f.code] = Number.isFinite(n) ? formatAmount(n) : out[f.code];
    }
    return out;
  }

  payProviderIcon(code: string, fallback?: string): string {
    if (fallback) return fallback;
    return PAY_PROVIDER_ICONS[String(code || '').toUpperCase()] || 'wallet-outline';
  }

  payProviderSub(code: string, fallback?: string): string {
    if (fallback) return fallback;
    const rail = String(code || '').toUpperCase();
    if (rail.includes('CARD')) return 'Carte';
    if (rail.includes('BANK')) return 'Compte bancaire';
    return 'Wallet mobile';
  }

  /** Options du select → items du bandeau horizontal (icon/sub serveur en priorité). */
  payProviderItems(field: JourneyField): CatalogItem[] {
    return (field.options || []).map((opt) => ({
      id: String(opt.value),
      label: opt.label || String(opt.value),
      sub: this.payProviderSub(String(opt.value), opt.sub),
      icon: this.payProviderIcon(String(opt.value), opt.icon)
    }));
  }

  /**
   * Sélection d'un moyen de paiement : retient le rail et, si le client a un
   * compte sur ce rail, préremplit le téléphone demandé par le formulaire.
   */
  selectPayProvider(value: string): void {
    this.form.get('payProvider')?.setValue(value);
    this.form.get('payProvider')?.markAsDirty();
    this.form.get('payProvider')?.markAsTouched();
    this.applyPhoneForRail(value);
  }

  /** Réseau destinataire (carnet / transfert) — même bandeau que payProvider. */
  selectDestinationProvider(value: string): void {
    this.form.get('destinationProvider')?.setValue(value);
    this.form.get('destinationProvider')?.markAsDirty();
    this.form.get('destinationProvider')?.markAsTouched();
    const bank = String(value || '').toUpperCase().includes('BANK');
    if (bank) {
      this.form.get('phoneNumber')?.setValue('');
    } else {
      this.form.get('accountNumber')?.setValue('');
      this.form.get('numeroCompte')?.setValue('');
      this.form.get('agence')?.setValue('');
      this.form.get('agencyCode')?.setValue('');
    }
  }

  /**
   * Si le compte actif (ou un compte débitable) est sur le rail choisi, son
   * msisdn alimente `phoneNumber` — le client peut encore le corriger.
   */
  private applyPhoneForRail(rail: string): void {
    if (!this.form.get('phoneNumber')) {
      return;
    }
    const candidates = this.clientAccounts.debitableOnRail(rail);
    const active = this.clientAccounts.active();
    const account =
      (active && candidates.some((a) => a.id === active.id) ? active : candidates[0]) ?? null;
    const phone = account?.msisdn?.trim();
    if (phone) {
      this.form.get('phoneNumber')?.setValue(phone);
      this.form.get('phoneNumber')?.markAsDirty();
    }
  }

  /**
   * Au premier affichage, propose le rail du compte actif s'il figure parmi
   * les options — même logique que le transfert pour le compte à débiter.
   */
  private prefillPayProviderFromActiveAccount(): void {
    const control = this.form.get('payProvider');
    if (!control || control.value) {
      return;
    }
    const field = this.fields.find((f) => f.code === 'payProvider');
    const options = field?.options ?? [];
    if (!options.length) {
      return;
    }
    const activeRail = this.clientAccounts.active()?.rail?.trim().toUpperCase();
    const match = options.find((o) => String(o.value).toUpperCase() === activeRail);
    if (match) {
      control.setValue(match.value);
      this.applyPhoneForRail(String(match.value));
    }
  }

  /** Défauts silencieux pour les champs masqués (currency = XOF, rail déjà choisi). */
  private prefillNoiseDefaults(): void {
    const currency = this.form.get('currency');
    if (currency && !currency.value) {
      currency.setValue('XOF');
    }
    const destRail = this.form.get('destRail');
    if (destRail && !destRail.value) {
      const initial = this.initial || {};
      const known = [initial['destRail'], initial['destinationProvider'], initial['DESTINATION']]
        .map((value) => (typeof value === 'string' ? value.trim() : ''))
        .find((value) => value.length > 0);
      if (known) {
        destRail.setValue(known);
      }
    }
  }

  /** Remplit les champs source masqués à partir du compte actif. */
  private prefillSourceFromActiveAccount(): void {
    if (!this.suppressSourceAccountUi) return;
    const account = this.clientAccounts.active() ?? this.clientAccounts.primary();
    if (!account) return;
    const rail = account.rail.trim().toUpperCase();
    const patch: Record<string, string> = {};
    if (this.form.get('sourceRail') && !this.form.get('sourceRail')?.value) {
      patch['sourceRail'] = rail;
    }
    if (this.form.get('sourceAccount') && account.number && !this.form.get('sourceAccount')?.value) {
      patch['sourceAccount'] = account.number;
    }
    if (account.msisdn) {
      if (this.form.get('msisdn') && !this.form.get('msisdn')?.value) {
        patch['msisdn'] = account.msisdn;
      }
      if (this.form.get('phoneNumber') && !this.form.get('phoneNumber')?.value) {
        patch['phoneNumber'] = account.msisdn;
      }
    }
    if (Object.keys(patch).length) {
      this.form.patchValue(patch);
    }
  }

  selectBillOption(code: string, value: string): void {
    this.form.get(code)?.setValue(value);
    this.form.get(code)?.markAsDirty();
    this.form.get(code)?.markAsTouched();
    const bills = this.initial?.['bills'];
    if (!Array.isArray(bills)) {
      return;
    }
    const match = bills.find((b) => {
      if (!b || typeof b !== 'object') {
        return false;
      }
      const row = b as Record<string, unknown>;
      const ref = row['billReference'] ?? row['reference'] ?? row['id'];
      return String(ref ?? '') === value;
    }) as Record<string, unknown> | undefined;
    if (!match) {
      return;
    }
    const amount = match['amountDue'] ?? match['amount'];
    if (amount != null && this.form.get('amount')) {
      const n = typeof amount === 'number' ? amount : parseAmount(amount);
      if (!Number.isNaN(n) && Number.isFinite(n)) {
        this.form.get('amount')?.setValue(formatAmount(n));
        this.form.get('amount')?.markAsDirty();
      }
    }
    const label = match['billLabel'] ?? match['label'] ?? match['customerName'];
    if (label != null && this.form.get('billLabel')) {
      this.form.get('billLabel')?.setValue(String(label));
      this.form.get('billLabel')?.markAsDirty();
    }
  }

  inputType(field: JourneyField): string {
    switch (field.type) {
      case 'EMAIL':
        return 'email';
      case 'PHONE':
        return 'tel';
      case 'MONEY':
        return 'text';
      case 'NUMBER':
        return 'number';
      case 'DATE':
        return 'date';
      default:
        return 'text';
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue() as Record<string, unknown>;
    for (const f of this.fields) {
      if (f.type === 'MONEY') {
        raw[f.code] = parseAmount(raw[f.code]);
      } else if (f.type === 'NUMBER') {
        raw[f.code] = Number(raw[f.code]);
      }
      if (f.type === 'CHECKBOX') {
        raw[f.code] = !!raw[f.code];
      }
    }
    this.submitted.emit(raw);
  }
}
