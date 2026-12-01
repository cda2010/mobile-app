"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CmCatalogSectionsComponent = void 0;
const core_1 = require("@angular/core");
const forms_1 = require("@angular/forms");
const angular_1 = require("@ionic/angular");
const translate_pipe_1 = require("../../core/i18n/translate.pipe");
const cm_entry_grid_component_1 = require("./cm-entry-grid.component");
const cm_filter_chips_component_1 = require("./cm-filter-chips.component");
const cm_leaf_list_component_1 = require("./cm-leaf-list.component");
const cm_shortcut_slide_component_1 = require("./cm-shortcut-slide.component");
const display_kind_1 = require("./display-kind");
/**
 * Hôte présentation — boucle `CatalogSection[]` → presenters shell.
 * Canal / composition viennent du backend ; ce composant ne fait que rendre.
 */
let CmCatalogSectionsComponent = class CmCatalogSectionsComponent {
    constructor() {
        this.sections = [];
        this.search = '';
        this.searchPlaceholder = 'Rechercher';
        this.listTitle = '';
        this.loading = false;
        this.hasMore = false;
        this.selectedFilterId = null;
        this.showAllChip = true;
        this.allLabel = 'Tous';
        this.itemSelect = new core_1.EventEmitter();
        this.filterSelect = new core_1.EventEmitter();
        this.searchChange = new core_1.EventEmitter();
        this.loadMore = new core_1.EventEmitter();
    }
    get firstSearchableLeafId() {
        const sec = this.sections.find((s) => this.kind(s) === 'LEAF_LIST' && s.searchable);
        return sec?.id ?? null;
    }
    kind(sec) {
        return (0, display_kind_1.normalizeDisplayKind)(sec.displayKind);
    }
    onSearch(value) {
        this.searchChange.emit(value ?? '');
    }
};
exports.CmCatalogSectionsComponent = CmCatalogSectionsComponent;
__decorate([
    (0, core_1.Input)()
], CmCatalogSectionsComponent.prototype, "sections", void 0);
__decorate([
    (0, core_1.Input)()
], CmCatalogSectionsComponent.prototype, "search", void 0);
__decorate([
    (0, core_1.Input)()
], CmCatalogSectionsComponent.prototype, "searchPlaceholder", void 0);
__decorate([
    (0, core_1.Input)()
], CmCatalogSectionsComponent.prototype, "listTitle", void 0);
__decorate([
    (0, core_1.Input)()
], CmCatalogSectionsComponent.prototype, "loading", void 0);
__decorate([
    (0, core_1.Input)()
], CmCatalogSectionsComponent.prototype, "hasMore", void 0);
__decorate([
    (0, core_1.Input)()
], CmCatalogSectionsComponent.prototype, "selectedFilterId", void 0);
__decorate([
    (0, core_1.Input)()
], CmCatalogSectionsComponent.prototype, "showAllChip", void 0);
__decorate([
    (0, core_1.Input)()
], CmCatalogSectionsComponent.prototype, "allLabel", void 0);
__decorate([
    (0, core_1.Output)()
], CmCatalogSectionsComponent.prototype, "itemSelect", void 0);
__decorate([
    (0, core_1.Output)()
], CmCatalogSectionsComponent.prototype, "filterSelect", void 0);
__decorate([
    (0, core_1.Output)()
], CmCatalogSectionsComponent.prototype, "searchChange", void 0);
__decorate([
    (0, core_1.Output)()
], CmCatalogSectionsComponent.prototype, "loadMore", void 0);
exports.CmCatalogSectionsComponent = CmCatalogSectionsComponent = __decorate([
    (0, core_1.Component)({
        selector: 'cm-catalog-sections',
        standalone: true,
        imports: [
            forms_1.FormsModule,
            angular_1.IonicModule,
            translate_pipe_1.TranslatePipe,
            cm_shortcut_slide_component_1.CmShortcutSlideComponent,
            cm_filter_chips_component_1.CmFilterChipsComponent,
            cm_leaf_list_component_1.CmLeafListComponent,
            cm_entry_grid_component_1.CmEntryGridComponent
        ],
        template: `
    @for (sec of sections; track sec.id) {
      @if (kind(sec) === 'LEAF_LIST' && sec.searchable && sec.id === firstSearchableLeafId) {
        <div class="search-box">
          <ion-icon name="search-outline" />
          <ion-input
            type="search"
            [ngModel]="search"
            (ngModelChange)="onSearch($event)"
            [placeholder]="searchPlaceholder | t"
          />
        </div>
      }

      @switch (kind(sec)) {
        @case ('SHORTCUT_SLIDE') {
          <cm-shortcut-slide
            [title]="sec.title || ''"
            [items]="sec.items"
            [selectedId]="sec.selectedId ?? null"
            (select)="itemSelect.emit($event)"
          />
        }
        @case ('FILTER_CHIPS') {
          <cm-filter-chips
            [title]="sec.title || ''"
            [items]="sec.items"
            [selectedId]="sec.selectedId ?? selectedFilterId"
            [showAll]="showAllChip"
            [allLabel]="allLabel"
            (select)="filterSelect.emit($event)"
          />
        }
        @case ('ENTRY_GRID') {
          <cm-entry-grid
            [title]="sec.title || ''"
            [items]="sec.items"
            [loading]="loading || !!sec.loading"
            (select)="itemSelect.emit($event)"
          />
        }
        @case ('LEAF_LIST') {
          <cm-leaf-list
            [items]="sec.items"
            [title]="listTitle || sec.title || ''"
            [loading]="loading || !!sec.loading"
            [hasMore]="hasMore || !!sec.hasMore"
            [selectedId]="sec.selectedId ?? null"
            (select)="itemSelect.emit($event)"
            (loadMore)="loadMore.emit()"
          />
        }
        @default {
          <cm-leaf-list
            [items]="sec.items"
            [title]="listTitle || sec.title || ''"
            [loading]="loading || !!sec.loading"
            [hasMore]="hasMore || !!sec.hasMore"
            [selectedId]="sec.selectedId ?? null"
            (select)="itemSelect.emit($event)"
            (loadMore)="loadMore.emit()"
          />
        }
      }
    }
  `,
        styles: `
    .search-box {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      margin: 0 0 0.85rem;
      padding: 0.55rem 0.85rem;
      border-radius: 14px;
      border: 1px solid var(--cm-line);
      background: #fff;
    }
    .search-box ion-icon { color: var(--cm-dim); font-size: 1.1rem; }
    .search-box ion-input { flex: 1; min-height: 1.4rem; --padding-start: 0; --padding-end: 0; }
  `
    })
], CmCatalogSectionsComponent);
