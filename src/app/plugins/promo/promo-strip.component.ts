import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PromoService } from './promo.service';

/**
 * Carrousel offres — contextualisé, dismiss 7j, pause au touch, tracking.
 */
@Component({
  standalone: true,
  selector: 'p2-promo-strip',
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    @if (!promo.hidden() && promos().length) {
      <section class="promo" [attr.aria-label]="'Offres' | t">
        <div class="head">
          <span class="label">{{ 'Pour vous' | t }}</span>
          <button type="button" class="later" (click)="dismiss()">
            {{ 'Plus tard' | t }}
          </button>
        </div>

        <div
          #track
          class="track"
          (scroll)="onScroll()"
          (pointerdown)="pauseAutoplay()"
          (touchstart)="pauseAutoplay()"
        >
          @for (p of promos(); track p.id) {
            <article class="card" [attr.data-tone]="p.tone" [class.has-image]="!!p.imageUrl">
              @if (p.imageUrl) {
                <img class="cover" [src]="p.imageUrl" [alt]="p.imageAlt || p.title" loading="lazy" />
              }
              <div class="glow" aria-hidden="true"></div>
              <div class="body">
                <div class="top">
                  <span class="eyebrow">{{ p.eyebrow | t }}</span>
                  @if (!p.imageUrl) {
                    <span class="ico"><ion-icon [name]="p.icon" /></span>
                  }
                </div>
                <h3>{{ p.title | t }}</h3>
                <p>{{ p.body | t }}</p>
                <a class="cta" [routerLink]="p.route" (click)="onClick(p.id)">
                  {{ p.cta | t }}
                  <ion-icon name="arrow-forward" />
                </a>
              </div>
            </article>
          }
        </div>

        <div class="dots" role="tablist">
          @for (p of promos(); track p.id; let i = $index) {
            <button
              type="button"
              class="dot"
              [class.on]="active() === i"
              [attr.aria-label]="p.title | t"
              (click)="goTo(i)"
            ></button>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .promo { margin: 0 0 1rem; }
    .head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 1.15rem 0.55rem;
    }
    .label {
      font-size: 0.72rem; font-weight: 800; letter-spacing: 0.06em;
      text-transform: uppercase; color: var(--cm-label);
    }
    .later {
      border: 0; background: transparent; color: var(--cm-link);
      font-size: 0.78rem; font-weight: 750; font-family: inherit; padding: 0.25rem 0.15rem;
    }
    .track {
      display: flex; gap: 0.75rem; overflow-x: auto;
      scroll-snap-type: x mandatory; scroll-padding-inline: 0.875rem;
      padding: 0 0.875rem; scrollbar-width: none; -webkit-overflow-scrolling: touch;
    }
    .track::-webkit-scrollbar { display: none; }
    .card {
      position: relative; flex: 0 0 min(86vw, 22rem); scroll-snap-align: start;
      border-radius: 18px; padding: 1.05rem 1.1rem 1.15rem; color: #fff;
      overflow: hidden; min-height: 9.5rem; isolation: isolate;
    }
    .card.has-image { padding: 0; display: flex; flex-direction: column; min-height: 14rem; }
    .cover {
      position: absolute; inset: 0; width: 100%; height: 100%;
      object-fit: cover; z-index: 0;
    }
    .card.has-image::after {
      content: ''; position: absolute; inset: 0; z-index: 0;
      background: linear-gradient(180deg, rgba(11,42,61,0.15) 0%, rgba(11,42,61,0.82) 70%);
    }
    .card.has-image .body {
      position: relative; z-index: 1; margin-top: auto;
      padding: 1.05rem 1.1rem 1.15rem;
    }
    .card[data-tone='blue'] {
      background: linear-gradient(145deg, #0077b8 0%, #009fe3 55%, #00b4d8 100%);
    }
    .card[data-tone='mint'] {
      background: linear-gradient(145deg, #0d7377 0%, #14919b 50%, #2dd4bf 100%);
    }
    .card[data-tone='navy'] {
      background: linear-gradient(145deg, #0b2a3d 0%, #123d56 55%, #1a5a7a 100%);
    }
    .card[data-tone='sand'] {
      background: linear-gradient(145deg, #8a5a12 0%, #c4892a 55%, #e0a84a 100%);
    }
    .glow {
      position: absolute; right: -20%; top: -30%; width: 60%; height: 90%;
      border-radius: 50%; background: rgba(255,255,255,0.14); filter: blur(2px);
      z-index: 0; pointer-events: none;
    }
    .top {
      position: relative; z-index: 1; display: flex; align-items: center;
      justify-content: space-between; gap: 0.5rem; margin-bottom: 0.65rem;
    }
    .eyebrow {
      display: inline-flex; padding: 0.22rem 0.55rem; border-radius: 999px;
      background: rgba(255,255,255,0.18); font-size: 0.65rem; font-weight: 800;
      letter-spacing: 0.04em; text-transform: uppercase;
    }
    .ico {
      width: 34px; height: 34px; border-radius: 11px; background: rgba(255,255,255,0.16);
      display: grid; place-items: center; font-size: 1.15rem;
    }
    h3 {
      position: relative; z-index: 1; margin: 0; font-size: 1.05rem; font-weight: 800;
      letter-spacing: -0.025em; line-height: 1.25; max-width: 16rem;
    }
    p {
      position: relative; z-index: 1; margin: 0.4rem 0 0.9rem; font-size: 0.78rem;
      font-weight: 550; line-height: 1.4; opacity: 0.9; max-width: 17rem;
    }
    .cta {
      position: relative; z-index: 1; display: inline-flex; align-items: center; gap: 0.35rem;
      height: 36px; padding: 0 0.9rem; border-radius: 999px; background: #fff;
      color: #0b2a3d; text-decoration: none; font-size: 0.78rem; font-weight: 800;
    }
    .cta ion-icon { font-size: 0.95rem; }
    .dots { display: flex; justify-content: center; gap: 0.35rem; margin-top: 0.7rem; }
    .dot {
      width: 6px; height: 6px; border-radius: 999px; border: 0; padding: 0;
      background: #c5d2db; transition: width 0.2s ease, background 0.2s ease;
    }
    .dot.on { width: 16px; background: var(--cm-blue); }
  `
})
export class PromoStripComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('track') private trackRef?: ElementRef<HTMLElement>;

  readonly promo = inject(PromoService);
  readonly promos = computed(() => this.promo.ranked());
  readonly active = signal(0);

  private timer: ReturnType<typeof setInterval> | null = null;
  private scrollRaf = 0;
  private autoplayPaused = false;
  private impressed = false;

  ngOnInit(): void {
    void this.promo.refresh();
  }

  ngAfterViewInit(): void {
    this.startAutoplay();
    if (!this.impressed && !this.promo.hidden()) {
      this.impressed = true;
      for (const p of this.promos()) this.promo.track('impression', p.id);
    }
  }

  ngOnDestroy(): void {
    this.clearTimer();
    if (this.scrollRaf) cancelAnimationFrame(this.scrollRaf);
  }

  dismiss(): void {
    this.promo.dismissForWeek();
    this.clearTimer();
  }

  onClick(id: string): void {
    this.promo.track('click', id);
  }

  pauseAutoplay(): void {
    this.autoplayPaused = true;
    this.clearTimer();
  }

  onScroll(): void {
    if (this.scrollRaf) cancelAnimationFrame(this.scrollRaf);
    this.scrollRaf = requestAnimationFrame(() => this.syncActive());
  }

  goTo(index: number): void {
    const el = this.trackRef?.nativeElement;
    if (!el) return;
    const card = el.children.item(index) as HTMLElement | null;
    if (!card) return;
    el.scrollTo({ left: card.offsetLeft - 14, behavior: 'smooth' });
    this.active.set(index);
    if (!this.autoplayPaused) this.resetTimer();
  }

  private next(): void {
    if (this.autoplayPaused) return;
    const n = this.promos().length;
    if (n < 2) return;
    this.goTo((this.active() + 1) % n);
  }

  private syncActive(): void {
    const el = this.trackRef?.nativeElement;
    if (!el || !el.children.length) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < el.children.length; i++) {
      const c = el.children.item(i) as HTMLElement;
      const center = c.offsetLeft + c.offsetWidth / 2;
      const d = Math.abs(center - mid);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    this.active.set(best);
  }

  private startAutoplay(): void {
    if (this.autoplayPaused || this.promo.hidden()) return;
    this.clearTimer();
    this.timer = setInterval(() => this.next(), 5500);
  }

  private resetTimer(): void {
    this.startAutoplay();
  }

  private clearTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
