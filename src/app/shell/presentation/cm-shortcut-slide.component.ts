import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { CatalogItem } from './display-kind';

/**
 * Presenter `SHORTCUT_SLIDE` — bandeau horizontal.
 *
 * Deux usages : raccourci simple (favoris, récents) et choix persistant quand
 * la section porte un `selectedId` — la carte retenue est alors marquée et
 * ramenée dans le champ de vision, comme le bandeau de comptes de l'accueil.
 */
@Component({
  selector: 'cm-shortcut-slide',
  standalone: true,
  imports: [IonicModule, TranslatePipe],
  template: `
    @if (title) {
      <label class="cm-field-label">{{ title | t }}</label>
    }
    <div class="favs" #track>
      @for (it of items; track it.id) {
        <button
          type="button"
          class="fav"
          [class.on]="it.id === selectedId"
          [attr.aria-pressed]="selectedId ? it.id === selectedId : null"
          (click)="choose(it, track)"
        >
          <span class="fav-icon"><ion-icon [name]="it.icon || 'bookmark-outline'" /></span>
          <strong>{{ it.label | t }}</strong>
          @if (it.sub) {
            <small>{{ it.sub | t }}</small>
          }
          @if (it.id === selectedId) {
            <ion-icon name="checkmark-circle" class="fav-check" />
          }
        </button>
      }
    </div>
  `,
  styles: `
    .favs {
      display: flex;
      gap: 0.55rem;
      overflow-x: auto;
      margin: 0 -1.25rem 1rem;
      padding: 0 1.25rem;
      scrollbar-width: none;
    }
    .favs::-webkit-scrollbar { display: none; }
    .fav {
      position: relative;
      flex: none;
      width: 108px;
      text-align: left;
      border: 1px solid var(--cm-line);
      background: #fff;
      border-radius: 16px;
      padding: 0.75rem;
    }
    .fav.on {
      border-color: var(--cm-blue, #009fe3);
      border-width: 1.5px;
    }
    .fav-check {
      position: absolute;
      top: 0.5rem;
      right: 0.5rem;
      font-size: 1rem;
      color: var(--cm-blue, #009fe3);
    }
    .fav-icon {
      width: 36px;
      height: 36px;
      border-radius: 12px;
      background: var(--cm-canvas);
      display: grid;
      place-items: center;
      color: var(--cm-ink);
      font-size: 1.1rem;
      margin-bottom: 0.4rem;
    }
    .fav strong {
      display: block;
      font-size: 0.78rem;
      color: var(--cm-ink);
    }
    .fav small {
      display: block;
      margin-top: 0.15rem;
      font-size: 0.68rem;
      color: var(--cm-label);
      font-weight: 600;
    }
  `
})
export class CmShortcutSlideComponent {
  @Input() items: CatalogItem[] = [];
  @Input() title = '';
  /** Item retenu. Absent : le bandeau reste un simple raccourci. */
  @Input() selectedId: string | null = null;
  @Output() readonly select = new EventEmitter<CatalogItem>();

  choose(item: CatalogItem, track: HTMLElement): void {
    this.select.emit(item);
    const index = this.items.findIndex((i) => i.id === item.id);
    const card = index >= 0 ? (track.children.item(index) as HTMLElement | null) : null;
    if (card) {
      track.scrollTo({ left: Math.max(0, card.offsetLeft - 20), behavior: 'smooth' });
    }
  }
}
