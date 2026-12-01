import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { CatalogItem } from './display-kind';

/**
 * Presenter `ENTRY_GRID` — grille d’icônes (catalogue court / web-like).
 */
@Component({
  selector: 'cm-entry-grid',
  standalone: true,
  imports: [IonicModule, TranslatePipe],
  template: `
    @if (title) {
      <label class="cm-field-label">{{ title | t }}</label>
    }
    @if (items.length) {
      <div class="grid">
        @for (it of items; track it.id) {
          <button
            type="button"
            class="tile"
            [class.on]="selectedId === it.id"
            (click)="select.emit(it)"
          >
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
      border: 1.5px solid var(--cm-line);
      background: #fff;
      border-radius: 16px;
      padding: 0.85rem 0.55rem;
      text-align: center;
      font-family: inherit;
      cursor: pointer;
    }
    .tile.on {
      border-color: var(--cm-blue, #009fe3);
      background: color-mix(in srgb, var(--cm-blue, #009fe3) 8%, #fff);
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
    .tile.on .tile-icon {
      color: var(--cm-blue, #009fe3);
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
export class CmEntryGridComponent {
  @Input() items: CatalogItem[] = [];
  @Input() title = '';
  @Input() loading = false;
  @Input() emptyTitle = '';
  @Input() selectedId: string | null = null;
  @Output() readonly select = new EventEmitter<CatalogItem>();
}
