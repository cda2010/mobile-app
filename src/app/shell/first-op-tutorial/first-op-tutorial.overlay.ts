import {
  Component,
  DestroyRef,
  NgZone,
  effect,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { FirstOpTutorialService } from './first-op-tutorial.service';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Overlay coachmark — dim + trou + bulle.
 * Monté une fois dans `app.component`.
 */
@Component({
  standalone: true,
  selector: 'p2-first-op-tutorial',
  imports: [IonicModule, TranslatePipe],
  template: `
    @if (tutorial.visible() && tutorial.current(); as step) {
      <div class="layer" role="dialog" [attr.aria-label]="step.title">
        @if (spot(); as s) {
          <div class="catch" (click)="tutorial.next()"></div>
          <div
            class="hole"
            [style.top.px]="s.top"
            [style.left.px]="s.left"
            [style.width.px]="s.width"
            [style.height.px]="s.height"
          ></div>
        } @else {
          <div class="dim" (click)="tutorial.next()"></div>
        }
        <div
          class="bubble"
          [class.center]="!spot()"
          [style.top.px]="bubbleTop()"
          [style.left.px]="bubbleLeft()"
        >
          <div class="meta">
            <span class="prog">{{ tutorial.progressLabel() }}</span>
            <button type="button" class="skip" (click)="tutorial.skip()">
              {{ 'Passer' | t }}
            </button>
          </div>
          <strong>{{ step.title | t }}</strong>
          <p>{{ step.body | t }}</p>
          <button type="button" class="next" (click)="tutorial.next()">
            {{ (tutorial.isLast() ? 'Terminer' : 'Suivant') | t }}
          </button>
        </div>
      </div>
    }
  `,
  styles: `
    .layer {
      position: fixed; inset: 0; z-index: 10000;
      pointer-events: auto;
    }
    .dim {
      position: absolute; inset: 0;
      background: rgba(8, 24, 36, 0.62);
    }
    .catch {
      position: absolute; inset: 0;
      background: transparent;
    }
    .hole {
      position: absolute;
      border-radius: 16px;
      box-shadow: 0 0 0 9999px rgba(8, 24, 36, 0.62);
      pointer-events: none;
      outline: 2px solid rgba(255, 255, 255, 0.85);
      outline-offset: 2px;
      transition: top 0.2s ease, left 0.2s ease, width 0.2s ease, height 0.2s ease;
    }
    .bubble {
      position: absolute;
      width: min(20.5rem, calc(100vw - 2rem));
      padding: 1rem 1.05rem 1.05rem;
      border-radius: 16px;
      background: #fff;
      color: var(--cm-ink);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.28);
      z-index: 1;
      transition: top 0.2s ease, left 0.2s ease;
    }
    .bubble.center {
      top: 50% !important;
      left: 50% !important;
      transform: translate(-50%, -50%);
    }
    .meta {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 0.55rem;
    }
    .prog {
      font-size: 0.68rem; font-weight: 800; letter-spacing: 0.04em;
      text-transform: uppercase; color: var(--cm-label);
    }
    .skip {
      border: 0; background: transparent; color: var(--cm-link);
      font-size: 0.78rem; font-weight: 750; font-family: inherit; padding: 0.2rem;
    }
    strong {
      display: block; font-size: 1.02rem; font-weight: 800;
      letter-spacing: -0.02em;
    }
    p {
      margin: 0.4rem 0 0.95rem; font-size: 0.86rem; font-weight: 550;
      line-height: 1.4; color: var(--cm-label);
    }
    .next {
      width: 100%; height: 44px; border: 0; border-radius: 12px;
      background: var(--cm-blue); color: #fff;
      font-size: 0.9rem; font-weight: 800; font-family: inherit;
    }
  `
})
export class FirstOpTutorialOverlayComponent {
  readonly tutorial = inject(FirstOpTutorialService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  readonly spot = signal<SpotlightRect | null>(null);
  readonly bubbleTop = signal(120);
  readonly bubbleLeft = signal(16);

  constructor() {
    effect(
      () => {
        const step = this.tutorial.current();
        const visible = this.tutorial.visible();
        if (!visible || !step) {
          this.spot.set(null);
          return;
        }
        queueMicrotask(() => this.measure(step.anchor));
        setTimeout(() => this.measure(step.anchor), 80);
        setTimeout(() => this.measure(step.anchor), 280);
      },
      { allowSignalWrites: true }
    );

    this.zone.runOutsideAngular(() => {
      fromEvent(window, 'resize')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          const step = this.tutorial.current();
          if (step) this.zone.run(() => this.measure(step.anchor));
        });
      fromEvent(window, 'scroll', { capture: true })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          const step = this.tutorial.current();
          if (step) this.zone.run(() => this.measure(step.anchor));
        });
    });
  }

  private measure(anchor?: string): void {
    if (!anchor) {
      this.spot.set(null);
      return;
    }
    const el = document.querySelector(`[data-tour="${anchor}"]`) as HTMLElement | null;
    if (!el) {
      this.spot.set(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 6;
    const rect: SpotlightRect = {
      top: Math.max(8, r.top - pad),
      left: Math.max(8, r.left - pad),
      width: Math.min(window.innerWidth - 16, r.width + pad * 2),
      height: Math.min(window.innerHeight - 16, r.height + pad * 2)
    };
    this.spot.set(rect);

    const bubbleW = Math.min(328, window.innerWidth - 32);
    const preferBelow = rect.top + rect.height + 12 + 180 < window.innerHeight;
    const top = preferBelow
      ? rect.top + rect.height + 12
      : Math.max(16, rect.top - 190);
    const left = Math.min(
      Math.max(16, rect.left),
      window.innerWidth - bubbleW - 16
    );
    this.bubbleTop.set(top);
    this.bubbleLeft.set(left);
  }
}
