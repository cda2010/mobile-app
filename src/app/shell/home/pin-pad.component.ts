import { Component, EventEmitter, Input, Output } from '@angular/core';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

/** Points de saisie du code secret. */
@Component({
  selector: 'app-pin-dots',
  standalone: true,
  template: `
    <div class="dots" [class.shake]="error">
      @for (i of slots; track i) {
        <span [class.filled]="filled > i"></span>
      }
    </div>
  `,
  styles: `
    .dots { display: flex; gap: 0.75rem; margin-top: 1rem; justify-content: center; }
    .dots span {
      width: 12px; height: 12px; border-radius: 50%;
      border: 1.5px solid rgba(255,255,255,0.45); background: transparent;
    }
    .dots span.filled { background: var(--cm-accent); border-color: var(--cm-accent); }
    .shake { animation: shake 0.35s; }
    @keyframes shake {
      25% { transform: translateX(-6px); }
      75% { transform: translateX(6px); }
    }
  `
})
export class PinDotsComponent {
  @Input() filled = 0;
  @Input() error = false;
  readonly slots = [0, 1, 2, 3];
}

/** Clavier numérique ; émet la valeur complète à chaque touche (4 chiffres maximum). */
@Component({
  selector: 'app-pin-pad',
  standalone: true,
  template: `
    <div class="pad">
      @for (k of keys; track $index) {
        <button type="button" class="key" [disabled]="!k || disabled" (click)="press(k)">
          {{ k === '⌫' ? '×' : k }}
        </button>
      }
    </div>
  `,
  styles: `
    .pad {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.4rem; max-width: 320px; width: 100%; margin: 0 auto;
    }
    .key {
      height: 58px; border: 0; border-radius: 14px; background: transparent;
      color: #fff; font-size: 1.5rem; font-weight: 700;
    }
    .key:active:not(:disabled) { background: rgba(255,255,255,0.24); }
    .key:disabled { opacity: 0; }
  `
})
export class PinPadComponent {
  @Input() value = '';
  @Input() disabled = false;
  @Output() valueChange = new EventEmitter<string>();
  readonly keys = KEYS;

  press(key: string): void {
    if (!key || this.disabled) return;
    if (key === '⌫') {
      this.valueChange.emit(this.value.slice(0, -1));
    } else if (this.value.length < 4) {
      this.valueChange.emit(this.value + key);
    }
  }
}
