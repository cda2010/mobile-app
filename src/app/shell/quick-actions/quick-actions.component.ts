import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import type { QuickActionDef } from '../../core/coris-data/quick-actions';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/** Bandeau quick actions — présentation pure (CDC shell/quick-actions). */
@Component({
  standalone: true,
  selector: 'p2-quick-actions',
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    <div class="quick" [class.slide]="slide">
      <div class="quick-track">
        @for (a of actions; track a.id) {
          <button
            type="button"
            class="quick-item"
            [routerLink]="a.route || null"
            [queryParams]="a.queryParams || null"
            [disabled]="!a.route"
          >
            <span class="qi" [attr.data-tone]="a.tone"><ion-icon [name]="a.icon" /></span>
            <span>{{ a.label | t }}</span>
          </button>
        }
      </div>
      <button
        type="button"
        class="quick-edit"
        [attr.aria-label]="'Modifier les actions rapides' | t"
        (click)="edit.emit()"
      >
        <ion-icon name="options-outline" />
      </button>
    </div>
  `,
  styles: `
    .quick {
      margin: -2.85rem 0.875rem 0; background: #fff; border-radius: 10px; padding: 1rem 0.625rem 0.85rem;
      box-shadow: 0 5px 10px rgba(6, 40, 58, 0.12); position: relative; z-index: 2;
    }
    .quick-track { display: grid; grid-template-columns: repeat(4, 1fr); }
    .quick.slide .quick-track {
      display: flex; gap: 0; overflow-x: auto; scroll-snap-type: x mandatory;
      scrollbar-width: none; -webkit-overflow-scrolling: touch;
      margin: 0 -0.35rem; padding: 0 0.35rem;
    }
    .quick.slide .quick-track::-webkit-scrollbar { display: none; }
    .quick.slide .quick-item {
      flex: 0 0 25%; width: 25%; scroll-snap-align: start; box-sizing: border-box;
    }
    .quick-item {
      border: 0; background: transparent; display: flex; flex-direction: column; align-items: center;
      gap: 0.5rem; font-size: 0.69rem; font-weight: 700; color: #3c4a54; min-height: 44px;
    }
    .quick-item:disabled { opacity: 0.55; }
    .quick-edit {
      position: absolute; top: 0.35rem; right: 0.35rem; width: 28px; height: 28px;
      border: 0; border-radius: 8px; background: var(--cm-canvas); color: var(--cm-label);
      display: grid; place-items: center; font-size: 0.95rem; z-index: 3;
    }
    .qi {
      width: 46px; height: 46px; border-radius: 10px; display: grid; place-items: center; font-size: 1.4rem;
    }
    .qi[data-tone='primary'] { background: var(--cm-blue); color: var(--cm-on-blue); }
    .qi[data-tone='ink'] { background: var(--cm-ink); color: #fff; }
    .qi[data-tone='soft'] { background: var(--cm-canvas); color: var(--cm-ink); }
    .qi[data-tone='primary'] ion-icon { transform: rotate(45deg); }
    .qi[data-tone='ink'] ion-icon { transform: rotate(-135deg); }
  `
})
export class QuickActionsComponent {
  @Input() actions: QuickActionDef[] = [];
  @Input() slide = false;
  @Output() readonly edit = new EventEmitter<void>();
}
