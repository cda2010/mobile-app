"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CmEntryGridComponent = void 0;
const core_1 = require("@angular/core");
const angular_1 = require("@ionic/angular");
const translate_pipe_1 = require("../../core/i18n/translate.pipe");
/**
 * Presenter `ENTRY_GRID` — grille d’icônes (catalogue court / web-like).
 */
let CmEntryGridComponent = class CmEntryGridComponent {
    constructor() {
        this.items = [];
        this.title = '';
        this.loading = false;
        this.emptyTitle = '';
        this.select = new core_1.EventEmitter();
    }
};
exports.CmEntryGridComponent = CmEntryGridComponent;
__decorate([
    (0, core_1.Input)()
], CmEntryGridComponent.prototype, "items", void 0);
__decorate([
    (0, core_1.Input)()
], CmEntryGridComponent.prototype, "title", void 0);
__decorate([
    (0, core_1.Input)()
], CmEntryGridComponent.prototype, "loading", void 0);
__decorate([
    (0, core_1.Input)()
], CmEntryGridComponent.prototype, "emptyTitle", void 0);
__decorate([
    (0, core_1.Output)()
], CmEntryGridComponent.prototype, "select", void 0);
exports.CmEntryGridComponent = CmEntryGridComponent = __decorate([
    (0, core_1.Component)({
        selector: 'cm-entry-grid',
        standalone: true,
        imports: [angular_1.IonicModule, translate_pipe_1.TranslatePipe],
        template: `
    @if (title) {
      <label class="cm-field-label">{{ title | t }}</label>
    }
    @if (items.length) {
      <div class="grid">
        @for (it of items; track it.id) {
          <button type="button" class="tile" (click)="select.emit(it)">
            <span class="tile-icon">
              <ion-icon [name]="it.icon || 'apps-outline'" />
            </span>
            <strong>{{ it.label | t }}</strong>
            @if (it.sub) {
              <small>{{ it.sub | t }}</small>
            }
          </button>
        }
      </div>
    } @else if (!loading) {
      <p class="empty">{{ (emptyTitle || 'Aucun élément') | t }}</p>
    }
    @if (loading) {
      <p class="hint">{{ 'Chargement…' | t }}</p>
    }
  `,
        styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.65rem;
      margin-bottom: 1rem;
    }
    .tile {
      border: 1px solid var(--cm-line);
      background: #fff;
      border-radius: 16px;
      padding: 0.85rem 0.55rem;
      text-align: center;
    }
    .tile-icon {
      width: 42px;
      height: 42px;
      margin: 0 auto 0.45rem;
      border-radius: 14px;
      background: var(--cm-canvas);
      display: grid;
      place-items: center;
      font-size: 1.25rem;
      color: var(--cm-ink);
    }
    .tile strong {
      display: block;
      font-size: 0.72rem;
      color: var(--cm-ink);
      line-height: 1.25;
    }
    .tile small {
      display: block;
      margin-top: 0.2rem;
      font-size: 0.62rem;
      color: var(--cm-label);
      font-weight: 600;
    }
    .empty, .hint {
      color: var(--cm-dim);
      font-size: 0.85rem;
      text-align: center;
      padding: 0.75rem 0;
    }
  `
    })
], CmEntryGridComponent);
