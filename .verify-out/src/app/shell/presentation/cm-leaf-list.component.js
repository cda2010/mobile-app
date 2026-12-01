"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CmLeafListComponent = void 0;
const core_1 = require("@angular/core");
const angular_1 = require("@ionic/angular");
const translate_pipe_1 = require("../../core/i18n/translate.pipe");
/**
 * Presenter `LEAF_LIST` — items sélectionnables (feuille).
 * Un seul cadre `cm-card group` ; search / pagination gérés par le parent.
 */
let CmLeafListComponent = class CmLeafListComponent {
    constructor() {
        this.items = [];
        this.title = '';
        this.countLabel = '';
        this.loading = false;
        this.hasMore = false;
        this.emptyTitle = 'Aucun facturier trouvé';
        this.emptySub = "Vérifiez l'orthographe ou changez de catégorie.";
        /** Item retenu. Absent : la liste reste une simple navigation. */
        this.selectedId = null;
        this.select = new core_1.EventEmitter();
        this.loadMore = new core_1.EventEmitter();
    }
};
exports.CmLeafListComponent = CmLeafListComponent;
__decorate([
    (0, core_1.Input)()
], CmLeafListComponent.prototype, "items", void 0);
__decorate([
    (0, core_1.Input)()
], CmLeafListComponent.prototype, "title", void 0);
__decorate([
    (0, core_1.Input)()
], CmLeafListComponent.prototype, "countLabel", void 0);
__decorate([
    (0, core_1.Input)()
], CmLeafListComponent.prototype, "loading", void 0);
__decorate([
    (0, core_1.Input)()
], CmLeafListComponent.prototype, "hasMore", void 0);
__decorate([
    (0, core_1.Input)()
], CmLeafListComponent.prototype, "emptyTitle", void 0);
__decorate([
    (0, core_1.Input)()
], CmLeafListComponent.prototype, "emptySub", void 0);
__decorate([
    (0, core_1.Input)()
], CmLeafListComponent.prototype, "selectedId", void 0);
__decorate([
    (0, core_1.Output)()
], CmLeafListComponent.prototype, "select", void 0);
__decorate([
    (0, core_1.Output)()
], CmLeafListComponent.prototype, "loadMore", void 0);
exports.CmLeafListComponent = CmLeafListComponent = __decorate([
    (0, core_1.Component)({
        selector: 'cm-leaf-list',
        standalone: true,
        imports: [angular_1.IonicModule, translate_pipe_1.TranslatePipe],
        template: `
    @if (title) {
      <div class="group-head">
        <span>{{ title | t }}</span>
        @if (countLabel) {
          <small>{{ countLabel }}</small>
        }
      </div>
    }

    @if (items.length > 0) {
      <div class="cm-card group-list">
        @for (it of items; track it.id; let last = $last) {
          <button
            type="button"
            class="list-row"
            [class.last]="last"
            [class.on]="it.id === selectedId"
            (click)="select.emit(it)"
          >
            <span class="list-icon">
              <ion-icon [name]="it.icon || 'receipt-outline'" />
            </span>
            <span class="list-txt">
              <strong>{{ it.label | t }}</strong>
              @if (it.sub) {
                <small>{{ it.sub | t }}</small>
              }
            </span>
            @if (it.id === selectedId) {
              <ion-icon name="checkmark-circle" color="primary" />
            } @else if (it.value) {
              <span class="val">{{ it.value | t }}</span>
            } @else {
              <ion-icon name="chevron-forward-outline" color="medium" />
            }
          </button>
        }
      </div>
    } @else if (!loading) {
      <div class="empty">
        <ion-icon name="search-outline" />
        <strong>{{ (emptyTitle || 'Aucun résultat') | t }}</strong>
        @if (emptySub) {
          <small>{{ emptySub | t }}</small>
        }
      </div>
    }

    @if (loading) {
      <p class="hint">{{ 'Chargement…' | t }}</p>
    }

    @if (hasMore) {
      <button type="button" class="load-more" [disabled]="loading" (click)="loadMore.emit()">
        {{ 'Voir plus' | t }}
      </button>
    }
  `,
        styles: `
    .group-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin: 0.35rem 0 0.45rem;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--cm-label);
    }
    .group-head small {
      text-transform: none;
      letter-spacing: 0;
      color: var(--cm-dim);
      font-weight: 700;
    }
    .group-list {
      padding: 0.15rem 0.35rem;
      border-radius: 18px;
    }
    .list-row {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.85rem 0.5rem;
      border: 0;
      border-bottom: 1px solid var(--cm-line-soft);
      background: transparent;
      text-align: left;
    }
    .list-row.last { border-bottom: 0; }
    .list-row.on .list-icon {
      background: color-mix(in srgb, var(--cm-blue, #009fe3) 12%, transparent);
      color: var(--cm-blue, #009fe3);
    }
    .list-icon {
      width: 42px;
      height: 42px;
      border-radius: 14px;
      background: var(--cm-canvas);
      display: grid;
      place-items: center;
      color: var(--cm-ink);
      font-size: 1.2rem;
      flex-shrink: 0;
    }
    .list-txt { flex: 1; min-width: 0; }
    .list-txt strong {
      display: block;
      font-size: 0.9rem;
      color: var(--cm-ink);
    }
    .list-txt small {
      display: block;
      margin-top: 0.15rem;
      font-size: 0.72rem;
      color: var(--cm-label);
      font-weight: 600;
    }
    .val {
      font-size: 0.88rem;
      font-weight: 800;
      color: var(--cm-ink);
      flex-shrink: 0;
    }
    .empty {
      padding: 2rem 1rem;
      text-align: center;
      color: var(--cm-label);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
    }
    .empty ion-icon { font-size: 2rem; color: var(--cm-dim); }
    .empty strong { color: var(--cm-ink); font-size: 0.92rem; }
    .hint {
      text-align: center;
      color: var(--cm-muted);
      font-size: 0.82rem;
      margin: 0.75rem 0;
    }
    .load-more {
      width: 100%;
      margin-top: 0.75rem;
      padding: 0.75rem;
      border-radius: 14px;
      border: 1px solid var(--cm-line);
      background: #fff;
      color: var(--cm-link);
      font-weight: 700;
    }
  `
    })
], CmLeafListComponent);
