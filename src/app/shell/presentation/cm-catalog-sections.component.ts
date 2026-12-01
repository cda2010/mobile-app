import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { CmEntryGridComponent } from './cm-entry-grid.component';
import { CmFilterChipsComponent } from './cm-filter-chips.component';
import { CmLeafListComponent } from './cm-leaf-list.component';
import { CmShortcutSlideComponent } from './cm-shortcut-slide.component';
import {
  normalizeDisplayKind,
  type CatalogItem,
  type CatalogSection,
  type DisplayKind
} from './display-kind';

/**
 * Hôte présentation — boucle `CatalogSection[]` → presenters shell.
 * Canal / composition viennent du backend ; ce composant ne fait que rendre.
 */
@Component({
  selector: 'cm-catalog-sections',
  standalone: true,
  imports: [
    FormsModule,
    IonicModule,
    TranslatePipe,
    CmShortcutSlideComponent,
    CmFilterChipsComponent,
    CmLeafListComponent,
    CmEntryGridComponent
  ],
  template: `
    @for (sec of sections; track sec.id) {
      @if (kind(sec) === 'LEAF_LIST' && sec.searchable && sec.id === firstSearchableLeafId) {
        <div class="search-panel">
          <div class="search-field">
            <ion-icon name="search-outline" aria-hidden="true" />
            <ion-input
              type="search"
              inputmode="search"
              enterkeyhint="search"
              [ngModel]="search"
              (ngModelChange)="onSearch($event)"
              [placeholder]="searchPlaceholder | t"
              [clearInput]="true"
              [attr.aria-label]="searchPlaceholder | t"
            />
          </div>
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
            [selectedId]="sec.selectedId ?? null"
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
    .search-panel { margin: 0 0 0.85rem; }
    .search-field {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      min-height: 48px;
      padding: 0.35rem 0.85rem 0.35rem 0.95rem;
      border-radius: 14px;
      border: 1.5px solid var(--cm-line);
      background: var(--cm-canvas, #f3f6f8);
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .search-field:focus-within {
      background: #fff;
      border-color: color-mix(in srgb, var(--cm-blue) 55%, var(--cm-line));
    }
    .search-field ion-icon {
      color: var(--cm-dim);
      font-size: 1.15rem;
      flex: none;
    }
    .search-field ion-input {
      flex: 1;
      min-height: 1.4rem;
      --padding-start: 0;
      --padding-end: 0;
      font-size: 0.92rem;
      font-weight: 600;
    }
  `
})
export class CmCatalogSectionsComponent {
  @Input() sections: CatalogSection[] = [];
  @Input() search = '';
  @Input() searchPlaceholder = 'Rechercher';
  @Input() listTitle = '';
  @Input() loading = false;
  @Input() hasMore = false;
  @Input() selectedFilterId: string | null = null;
  @Input() showAllChip = true;
  @Input() allLabel = 'Tous';

  @Output() readonly itemSelect = new EventEmitter<CatalogItem>();
  @Output() readonly filterSelect = new EventEmitter<string | null>();
  @Output() readonly searchChange = new EventEmitter<string>();
  @Output() readonly loadMore = new EventEmitter<void>();

  get firstSearchableLeafId(): string | null {
    const sec = this.sections.find(
      (s) => this.kind(s) === 'LEAF_LIST' && s.searchable
    );
    return sec?.id ?? null;
  }

  kind(sec: CatalogSection): DisplayKind {
    return normalizeDisplayKind(sec.displayKind);
  }

  onSearch(value: string): void {
    this.searchChange.emit(value ?? '');
  }
}
