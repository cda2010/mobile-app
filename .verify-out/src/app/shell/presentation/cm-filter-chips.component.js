"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CmFilterChipsComponent = void 0;
const core_1 = require("@angular/core");
const angular_1 = require("@ionic/angular");
const translate_pipe_1 = require("../../core/i18n/translate.pipe");
/**
 * Presenter `FILTER_CHIPS` — slide horizontal de filtres (catégories, canaux).
 * Pas de cadre : oriente la liste sœur, ne déclenche pas un parcours métier.
 */
let CmFilterChipsComponent = class CmFilterChipsComponent {
    constructor() {
        this.items = [];
        this.selectedId = null;
        this.title = '';
        this.showAll = true;
        this.allLabel = 'Tous';
        this.select = new core_1.EventEmitter();
    }
};
exports.CmFilterChipsComponent = CmFilterChipsComponent;
__decorate([
    (0, core_1.Input)()
], CmFilterChipsComponent.prototype, "items", void 0);
__decorate([
    (0, core_1.Input)()
], CmFilterChipsComponent.prototype, "selectedId", void 0);
__decorate([
    (0, core_1.Input)()
], CmFilterChipsComponent.prototype, "title", void 0);
__decorate([
    (0, core_1.Input)()
], CmFilterChipsComponent.prototype, "showAll", void 0);
__decorate([
    (0, core_1.Input)()
], CmFilterChipsComponent.prototype, "allLabel", void 0);
__decorate([
    (0, core_1.Output)()
], CmFilterChipsComponent.prototype, "select", void 0);
exports.CmFilterChipsComponent = CmFilterChipsComponent = __decorate([
    (0, core_1.Component)({
        selector: 'cm-filter-chips',
        standalone: true,
        imports: [angular_1.IonicModule, translate_pipe_1.TranslatePipe],
        template: `
    @if (title) {
      <label class="cm-field-label">{{ title | t }}</label>
    }
    <div class="chips-row">
      @if (showAll) {
        <button
          type="button"
          class="channel-chip"
          [class.on]="selectedId == null"
          (click)="select.emit(null)"
        >
          {{ allLabel | t }}
        </button>
      }
      @for (it of items; track it.id) {
        <button
          type="button"
          class="channel-chip"
          [class.on]="selectedId === it.id"
          (click)="select.emit(it.id)"
        >
          {{ it.label | t }}
        </button>
      }
    </div>
  `,
        styles: `
    .chips-row {
      display: flex;
      gap: 0.45rem;
      overflow-x: auto;
      margin: 0 -1.25rem 0.75rem;
      padding: 0 1.25rem 0.15rem;
      scrollbar-width: none;
    }
    .chips-row::-webkit-scrollbar { display: none; }
    .channel-chip {
      flex: none;
      padding: 0.55rem 0.9rem;
      border-radius: 12px;
      border: 1px solid var(--cm-line);
      background: #fff;
      color: var(--cm-ink);
      font-size: 0.78rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .channel-chip.on {
      background: var(--cm-blue);
      border-color: var(--cm-blue);
      color: #fff;
    }
  `
    })
], CmFilterChipsComponent);
