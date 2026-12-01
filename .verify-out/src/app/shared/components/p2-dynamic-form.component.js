"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.P2DynamicFormComponent = void 0;
const common_1 = require("@angular/common");
const core_1 = require("@angular/core");
const forms_1 = require("@angular/forms");
const angular_1 = require("@ionic/angular");
const dynamic_form_service_1 = require("../../core/journey/dynamic-form.service");
const translate_pipe_1 = require("../../core/i18n/translate.pipe");
let P2DynamicFormComponent = class P2DynamicFormComponent {
    constructor() {
        this.forms = (0, core_1.inject)(dynamic_form_service_1.DynamicFormService);
        this.fields = [];
        this.initial = {};
        this.chips = [];
        /** Cash App–style giant amount when a single MONEY field is shown. */
        this.heroAmount = false;
        /** Libellé CTA (ex. action gateway « Continuer »). */
        this.submitLabel = '';
        this.submitted = new core_1.EventEmitter();
        this.form = this.forms.build([]);
        this.fieldSignature = '';
    }
    ngOnChanges(changes) {
        if (changes['fields']) {
            const nextSig = this.signature(this.fields);
            if (nextSig !== this.fieldSignature) {
                this.fieldSignature = nextSig;
                this.form = this.forms.build(this.fields);
                this.form.patchValue(this.initial || {});
            }
        }
        else if (changes['initial'] && this.form.pristine) {
            this.form.patchValue(this.initial || {});
        }
    }
    signature(fields) {
        return (fields || [])
            .map((f) => `${f.code}:${f.type}:${f.required ? 1 : 0}:${(f.options || []).map((o) => o.value).join('|')}`)
            .join(',');
    }
    /**
     * Écrase des champs depuis l'app — un changement de compte à débiter, par
     * exemple. Contrairement à `initial`, s'applique même sur un formulaire déjà
     * touché : le choix du client est plus récent que sa saisie.
     */
    applyValues(values) {
        const known = Object.fromEntries(Object.entries(values || {}).filter(([code]) => !!this.form.get(code)));
        if (Object.keys(known).length) {
            this.form.patchValue(known);
        }
    }
    setChip(code, value) {
        this.form.get(code)?.setValue(value);
        this.form.get(code)?.markAsDirty();
    }
    selectBillOption(code, value) {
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
            const row = b;
            const ref = row['billReference'] ?? row['reference'] ?? row['id'];
            return String(ref ?? '') === value;
        });
        if (!match) {
            return;
        }
        const amount = match['amountDue'] ?? match['amount'];
        if (amount != null && this.form.get('amount')) {
            const n = typeof amount === 'number' ? amount : Number(String(amount).replace(',', '.'));
            if (!Number.isNaN(n)) {
                this.form.get('amount')?.setValue(n);
                this.form.get('amount')?.markAsDirty();
            }
        }
        const label = match['billLabel'] ?? match['label'] ?? match['customerName'];
        if (label != null && this.form.get('billLabel')) {
            this.form.get('billLabel')?.setValue(String(label));
            this.form.get('billLabel')?.markAsDirty();
        }
    }
    inputType(field) {
        switch (field.type) {
            case 'EMAIL':
                return 'email';
            case 'PHONE':
                return 'tel';
            case 'NUMBER':
            case 'MONEY':
                return 'number';
            case 'DATE':
                return 'date';
            default:
                return 'text';
        }
    }
    submit() {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }
        const raw = this.form.getRawValue();
        for (const f of this.fields) {
            if (f.type === 'MONEY' || f.type === 'NUMBER') {
                raw[f.code] = Number(raw[f.code]);
            }
            if (f.type === 'CHECKBOX') {
                raw[f.code] = !!raw[f.code];
            }
        }
        this.submitted.emit(raw);
    }
};
exports.P2DynamicFormComponent = P2DynamicFormComponent;
__decorate([
    (0, core_1.Input)({ required: true })
], P2DynamicFormComponent.prototype, "fields", void 0);
__decorate([
    (0, core_1.Input)()
], P2DynamicFormComponent.prototype, "initial", void 0);
__decorate([
    (0, core_1.Input)()
], P2DynamicFormComponent.prototype, "chips", void 0);
__decorate([
    (0, core_1.Input)()
], P2DynamicFormComponent.prototype, "heroAmount", void 0);
__decorate([
    (0, core_1.Input)()
], P2DynamicFormComponent.prototype, "submitLabel", void 0);
__decorate([
    (0, core_1.Output)()
], P2DynamicFormComponent.prototype, "submitted", void 0);
exports.P2DynamicFormComponent = P2DynamicFormComponent = __decorate([
    (0, core_1.Component)({
        selector: 'p2-dynamic-form',
        standalone: true,
        imports: [angular_1.IonicModule, forms_1.ReactiveFormsModule, common_1.DecimalPipe, translate_pipe_1.TranslatePipe],
        template: `
    <form [formGroup]="form" (ngSubmit)="submit()">
      @for (field of fields; track field.code) {
        @if (field.type === 'MONEY' && heroAmount) {
          <div class="cm-amount-hero">
            <div class="currency-tag">
              <ion-icon name="cash-outline" />
              FCFA
            </div>
            <div class="cm-input-shell amount-shell">
              <ion-input
                [formControlName]="field.code"
                type="number"
                inputmode="numeric"
                placeholder="0"
              />
            </div>
            <div class="suffix">{{ field.label | t }}</div>
          </div>
          @if (chips.length) {
            <div class="cm-chip-row">
              @for (c of chips; track c) {
                <button
                  type="button"
                  class="cm-chip"
                  [class.active]="form.get(field.code)?.value == c"
                  (click)="setChip(field.code, c)"
                >
                  {{ c | number: '1.0-0' }}
                </button>
              }
            </div>
          }
        } @else if (field.type === 'SELECT') {
          <label class="cm-field-label">{{ field.label | t }}{{ field.required ? ' *' : '' }}</label>
          @if (field.code === 'billReference' && (field.options?.length ?? 0) > 0) {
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
                </button>
              }
            </div>
          } @else {
            <div class="cm-input-shell select-shell">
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
          }
        } @else if (field.type === 'CHECKBOX') {
          <label class="check-row">
            <ion-checkbox [formControlName]="field.code" labelPlacement="end" justify="start">
              {{ field.label | t }}{{ field.required ? ' *' : '' }}
            </ion-checkbox>
          </label>
        } @else {
          <label class="cm-field-label">{{ field.label | t }}{{ field.required ? ' *' : '' }}</label>
          <div class="cm-input-shell" [class.amount-shell]="field.type === 'MONEY'">
            <ion-input
              [formControlName]="field.code"
              [type]="inputType(field)"
              [placeholder]="field.placeholder ? (field.placeholder | t) : ''"
              [inputmode]="field.type === 'MONEY' || field.type === 'NUMBER' || field.type === 'PHONE' ? 'numeric' : 'text'"
            />
            @if (field.type === 'MONEY') {
              <span class="currency">FCFA</span>
            }
          </div>
          @if (field.type === 'MONEY' && chips.length) {
            <div class="cm-chip-row">
              @for (c of chips; track c) {
                <button
                  type="button"
                  class="cm-chip"
                  [class.active]="form.get(field.code)?.value == c"
                  (click)="setChip(field.code, c)"
                >
                  {{ c | number: '1.0-0' }}
                </button>
              }
            </div>
          }
        }
      }

      <button
        type="submit"
        class="cta"
        [class.on]="form.valid"
        [disabled]="form.invalid"
      >
        {{ (submitLabel || 'Continuer') | t }}
      </button>
    </form>
  `,
        styles: `
    :host { display: block; }
    .amount-shell {
      display: flex;
      align-items: center;
      padding-inline: 0.85rem;
    }
    .currency {
      font-weight: 750;
      color: var(--cm-muted);
      letter-spacing: -0.01em;
    }
    .select-shell {
      padding-inline: 0.35rem;
    }
    .select-shell ion-select {
      width: 100%;
      min-height: 2.4rem;
      --padding-start: 0.5rem;
    }
    .bill-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 0.85rem;
    }
    .bill-card {
      text-align: left;
      border: 1px solid var(--cm-line, #e3edf4);
      border-radius: 14px;
      padding: 0.85rem 1rem;
      background: var(--cm-surface, #fff);
      cursor: pointer;
      font-family: inherit;
    }
    .bill-card.selected {
      border-color: var(--cm-blue, #009fe3);
      box-shadow: 0 0 0 1px var(--cm-blue, #009fe3);
    }
    .bill-card-main {
      font-weight: 700;
      font-size: 0.95rem;
      color: var(--cm-ink, #0f172a);
    }
    .bill-card-ref {
      font-family: ui-monospace, monospace;
      font-size: 0.75rem;
      color: var(--cm-muted, #64748b);
      margin-top: 0.25rem;
    }
    .check-row {
      display: block;
      margin: 0.35rem 0 1rem;
    }
    .check-row ion-checkbox {
      --size: 1.15rem;
      font-size: 0.92rem;
      font-weight: 600;
      color: var(--cm-ink);
      white-space: normal;
      align-items: flex-start;
    }
    .cm-input-shell {
      margin-bottom: 0.65rem;
    }
    /* Même CTA que shell/flow (transfert) — gris inactif, bleu actif. */
    :host button.cta {
      display: block;
      width: 100%;
      height: 56px;
      margin-top: 0.65rem;
      padding: 0;
      border: 0;
      border-radius: 16px;
      background: var(--cm-line, #e3edf4) !important;
      color: var(--cm-faint, #7c8b96) !important;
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
    :host button.cta.on {
      background: var(--cm-blue, #009fe3) !important;
      color: var(--cm-on-blue, #ffffff) !important;
    }
    :host button.cta:disabled {
      opacity: 0.95;
      cursor: default;
    }
    :host button.cta.on:active {
      transform: scale(0.985);
    }
  `
    })
], P2DynamicFormComponent);
