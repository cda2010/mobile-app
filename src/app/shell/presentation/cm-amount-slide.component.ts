import { Component, EventEmitter, Input, Output } from '@angular/core';
import { formatAmount, formatFcfa } from '../../core/coris-data/format';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/**
 * Bandeau de montants exemples (chips).
 * Scroll horizontal, pastilles plus lisibles, état sélectionné clair.
 */
@Component({
  selector: 'cm-amount-slide',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    @if (amounts?.length) {
      @if (label) {
        <div class="label">{{ label | t }}</div>
      }
      <div
        class="amounts-slide"
        role="listbox"
        [attr.aria-label]="(label || 'Montants suggérés') | t"
      >
        @for (a of amounts; track a) {
          <button
            type="button"
            class="amt"
            role="option"
            [class.on]="a === selected"
            [attr.aria-selected]="a === selected"
            (click)="pick(a)"
          >
            <span class="amt-value">{{ display(a) }}</span>
            @if (format === 'amount') {
              <span class="amt-unit">F</span>
            }
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .label {
      margin: 0.75rem 0 0.45rem;
      font-size: 0.7rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--cm-label, #8b9ba7);
    }
    .amounts-slide {
      display: flex;
      gap: 0.5rem;
      margin: 0.55rem 0 0.1rem;
      padding: 0.1rem 0.05rem 0.35rem;
      overflow-x: auto;
      scroll-snap-type: x proximity;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }
    .amounts-slide::-webkit-scrollbar {
      display: none;
    }
    .amt {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: baseline;
      justify-content: center;
      gap: 0.2rem;
      min-height: 40px;
      min-width: 4.25rem;
      padding: 0.45rem 0.85rem;
      border-radius: 10px;
      border: 1.5px solid var(--cm-line, #e3edf4);
      background: var(--cm-surface, #fff);
      box-shadow: 0 1px 0 rgba(6, 40, 58, 0.04);
      font-family: inherit;
      color: var(--cm-ink, #06283a);
      white-space: nowrap;
      cursor: pointer;
      scroll-snap-align: start;
      transition:
        background 0.15s ease,
        border-color 0.15s ease,
        color 0.15s ease,
        transform 0.12s ease;
      -webkit-tap-highlight-color: transparent;
    }
    .amt:active {
      transform: scale(0.97);
    }
    .amt-value {
      font-size: 0.88rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      font-variant-numeric: tabular-nums;
    }
    .amt-unit {
      font-size: 0.68rem;
      font-weight: 750;
      color: var(--cm-faint, #7c8b96);
    }
    .amt.on {
      border-color: var(--cm-blue, #009fe3);
      background: color-mix(in srgb, var(--cm-blue, #009fe3) 12%, #fff);
      color: var(--cm-blue, #009fe3);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--cm-blue, #009fe3) 18%, transparent);
    }
    .amt.on .amt-unit {
      color: var(--cm-blue, #009fe3);
      opacity: 0.85;
    }
    @media (prefers-reduced-motion: reduce) {
      .amt {
        transition: none;
      }
      .amt:active {
        transform: none;
      }
    }
  `
})
export class CmAmountSlideComponent {
  /** Montants proposés (FCFA). */
  @Input({ required: true }) amounts: readonly number[] | number[] = [];
  /** Montant actuellement sélectionné. */
  @Input() selected: number | null = null;
  /** Libellé optionnel au-dessus du slide. */
  @Input() label = '';
  /**
   * `fcfa` → « 10 000 F » (plugins),
   * `amount` → valeur + unité « F » séparée (formulaires gateway).
   */
  @Input() format: 'fcfa' | 'amount' = 'fcfa';

  @Output() readonly select = new EventEmitter<number>();

  display(n: number): string {
    return this.format === 'amount' ? formatAmount(n) : formatFcfa(n);
  }

  pick(n: number): void {
    this.select.emit(n);
  }
}
