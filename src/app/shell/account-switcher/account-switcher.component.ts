import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import type { ClientAccountView } from '../../core/accounts/client-account.model';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/** Chips comptes (slide) — AccountSwitcher CDC. */
@Component({
  standalone: true,
  selector: 'p2-account-switcher',
  imports: [IonicModule, TranslatePipe],
  template: `
    <div class="chips-wrap">
      <div class="chips" #acctSlides (scroll)="onScroll(acctSlides)">
        @for (a of accounts; track a.id; let i = $index) {
          <button
            type="button"
            class="chip"
            [class.on]="selectedIndex === i"
            (click)="select(i, acctSlides)"
          >
            <div class="chip-top">
              <ion-icon [name]="a.icon" />
              <span>{{ a.name | t }}</span>
            </div>
          </button>
        }
      </div>
    </div>
  `,
  styles: `
    .chips-wrap {
      container-type: inline-size;
      container-name: acct-chips;
      margin: 0.35rem 0.875rem 0.5rem;
    }
    .chips {
      display: flex; gap: 0.5rem; overflow-x: auto; scroll-snap-type: x mandatory;
      padding: 0.5rem 0.15rem 0.25rem; scrollbar-width: none; -webkit-overflow-scrolling: touch;
    }
    .chips::-webkit-scrollbar { display: none; }
    .chip {
      flex: none; width: calc((100% - 0.5rem) / 2.15); max-width: 11.5rem;
      scroll-snap-align: start; box-sizing: border-box; text-align: left;
      border: 1.5px solid var(--cm-line); background: #fff; border-radius: 10px;
      padding: 0.6rem 0.65rem; color: #3c4a54;
      box-shadow: 0 2px 8px rgba(6, 40, 58, 0.05);
    }
    .chip.on {
      background: var(--cm-blue); border-color: var(--cm-blue); color: #fff;
      box-shadow: 0 6px 16px rgba(0, 159, 227, 0.28);
    }
    .chip-top {
      display: flex; align-items: center; gap: 0.35rem;
      font-size: clamp(0.6rem, 3.2cqi, 0.78rem); font-weight: 700; min-width: 0;
    }
    .chip-top ion-icon { font-size: clamp(0.95rem, 4.2cqi, 1.1rem); flex: none; }
    .chip-top span {
      min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    @container acct-chips (min-width: 360px) {
      .chip { width: calc((100% - 1rem) / 2.55); padding: 0.65rem 0.7rem; }
    }
    @container acct-chips (min-width: 420px) {
      .chip { width: calc((100% - 1rem) / 3.15); }
    }
    @container acct-chips (min-width: 520px) {
      .chip { width: calc((100% - 1.5rem) / 4); max-width: none; }
    }
  `
})
export class AccountSwitcherComponent {
  @Input() accounts: ClientAccountView[] = [];
  @Input() selectedIndex = 0;
  @Output() readonly selectedIndexChange = new EventEmitter<number>();

  select(i: number, el?: HTMLElement): void {
    this.selectedIndexChange.emit(i);
    if (!el) return;
    const card = el.children.item(i) as HTMLElement | null;
    if (!card) return;
    el.scrollTo({ left: Math.max(0, card.offsetLeft - 14), behavior: 'smooth' });
  }

  onScroll(el: HTMLElement): void {
    const cards = Array.from(el.children) as HTMLElement[];
    if (!cards.length) return;
    const edge = el.scrollLeft + 28;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    cards.forEach((card, i) => {
      const dist = Math.abs(card.offsetLeft - edge);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    if (best !== this.selectedIndex) this.selectedIndexChange.emit(best);
  }
}
