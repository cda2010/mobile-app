import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { CatalogItem } from './display-kind';

/**
 * Presenter `FILTER_CHIPS` — pastilles critères en défilement horizontal.
 * Sélection exclusive ; oriente la liste sœur sans lancer de parcours.
 */
@Component({
  selector: 'cm-filter-chips',
  standalone: true,
  imports: [IonicModule, TranslatePipe],
  template: `
    @if (title) {
      <p class="chips-kicker">{{ title | t }}</p>
    }
    <div class="chips-scroller" role="listbox" [attr.aria-label]="(title || 'Filtres') | t">
      <div class="chips-row">
        @if (showAll) {
          <button
            type="button"
            class="chip"
            role="option"
            [attr.aria-selected]="selectedId == null"
            [class.on]="selectedId == null"
            (click)="select.emit(null)"
          >
            {{ allLabel | t }}
          </button>
        }
        @for (it of items; track it.id) {
          <button
            type="button"
            class="chip"
            role="option"
            [attr.aria-selected]="selectedId === it.id"
            [class.on]="selectedId === it.id"
            (click)="select.emit(it.id)"
          >
            @if (it.icon) {
              <ion-icon [name]="it.icon" />
            }
            <span>{{ it.label | t }}</span>
          </button>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; margin-bottom: 0.85rem; }
    .chips-kicker {
      margin: 0 0 0.45rem;
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--cm-label);
    }
    .chips-scroller {
      position: relative;
      margin: 0 -1.25rem;
      /* Ombre latérale = indice de scroll */
      mask-image: linear-gradient(
        to right,
        transparent 0,
        #000 0.75rem,
        #000 calc(100% - 0.75rem),
        transparent 100%
      );
    }
    .chips-row {
      display: flex;
      gap: 0.4rem;
      overflow-x: auto;
      padding: 0.1rem 1.25rem 0.2rem;
      scroll-snap-type: x proximity;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }
    .chips-row::-webkit-scrollbar { display: none; }
    .chip {
      flex: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.35rem;
      min-height: 36px;
      padding: 0.4rem 0.9rem;
      border-radius: 999px;
      border: 1.5px solid transparent;
      background: var(--cm-canvas, #f3f6f8);
      color: var(--cm-ink-soft, #3c4a54);
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: -0.01em;
      white-space: nowrap;
      scroll-snap-align: start;
      transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
      -webkit-tap-highlight-color: transparent;
    }
    .chip ion-icon {
      font-size: 0.95rem;
      margin-inline-start: -0.1rem;
    }
    .chip:active { opacity: 0.85; }
    .chip.on {
      background: var(--cm-blue);
      border-color: var(--cm-blue);
      color: #fff;
      font-weight: 800;
      box-shadow: 0 4px 12px color-mix(in srgb, var(--cm-blue) 28%, transparent);
    }
  `
})
export class CmFilterChipsComponent {
  @Input() items: CatalogItem[] = [];
  @Input() selectedId: string | null = null;
  @Input() title = '';
  @Input() showAll = true;
  @Input() allLabel = 'Tous';
  @Output() readonly select = new EventEmitter<string | null>();
}
