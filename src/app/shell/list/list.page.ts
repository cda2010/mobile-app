import { Component, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { Location } from '@angular/common';
import { map } from 'rxjs/operators';
import {
  InfoListRegistryService,
  type ListDef,
  type ListRowData
} from '../../core/info-list/info-list-registry.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/** List — conversion Angular de app/ListScreen.tsx ; contenu via InfoListRegistry. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    <ion-content [fullscreen]="true">
      @if (list(); as l) {
        <header class="plain">
          <button type="button" class="back" (click)="goBack()" [attr.aria-label]="'Retour' | t">
            <ion-icon name="arrow-back" />
          </button>
          <h1>{{ l.title | t }}</h1>
          <p>{{ l.sub | t }}</p>
        </header>

        <div class="body">
          @for (g of l.groups; track g.title) {
            <h3>{{ g.title | t }}</h3>
            <div class="cm-card group">
              @for (it of g.items; track it.label; let last = $last) {
                <button
                  type="button"
                  class="row"
                  [class.last]="last"
                  [class.tap]="!!it.successTitle"
                  (click)="onRow(it)"
                >
                  <span class="icon"><ion-icon [name]="it.icon" /></span>
                  <span class="txt">
                    <strong>{{ it.label | t }}</strong>
                    <small>{{ it.sub | t }}</small>
                  </span>
                  @if (it.value) {
                    <span class="val" [style.color]="it.valueColor || null">{{
                      it.value | t
                    }}</span>
                  } @else {
                    <ion-icon name="chevron-forward-outline" color="medium" />
                  }
                </button>
              }
            </div>
          }

          @if (l.ctaLabel) {
            <button type="button" class="cta" (click)="onCta()">{{ l.ctaLabel | t }}</button>
          }
        </div>
      }
    </ion-content>
  `,
  styles: `
    .plain {
      padding: calc(1.2rem + env(safe-area-inset-top)) 1.25rem 1.35rem;
      background: #fff;
    }
    .back {
      width: 40px; height: 40px; border-radius: 20px; border: 1px solid var(--cm-line);
      background: #fff; color: var(--cm-ink); display: grid; place-items: center; font-size: 1.15rem;
    }
    h1 {
      margin: 1rem 0 0; font-size: 1.85rem; font-weight: 800;
      letter-spacing: -0.03em; color: var(--cm-ink);
    }
    p { margin: 0.4rem 0 0; font-size: 0.82rem; font-weight: 500; color: var(--cm-faint); line-height: 1.45; }
    .body { padding: 0.35rem 1.25rem calc(2rem + env(safe-area-inset-bottom)); }
    h3 {
      margin: 0.55rem 0 0.6rem; font-size: 0.75rem; font-weight: 800;
      letter-spacing: 0.06em; text-transform: uppercase; color: var(--cm-label);
    }
    .group { padding: 0.2rem 0.35rem; border-radius: 18px; margin-bottom: 1.1rem; }
    .row {
      width: 100%; display: flex; align-items: center; gap: 0.85rem;
      padding: 0.85rem 0.5rem; border: 0; background: transparent;
      border-bottom: 1px solid var(--cm-line-soft); text-align: left;
    }
    .row.last { border-bottom: 0; }
    .row.tap { cursor: pointer; }
    .icon {
      width: 42px; height: 42px; border-radius: 14px; background: var(--cm-canvas);
      color: var(--cm-ink); display: grid; place-items: center; font-size: 1.2rem; flex-shrink: 0;
    }
    .txt { flex: 1; min-width: 0; }
    .txt strong { display: block; font-size: 0.92rem; font-weight: 700; color: var(--cm-ink); }
    .txt small { display: block; margin-top: 0.15rem; font-size: 0.72rem; color: var(--cm-label); font-weight: 600; }
    .val { font-size: 0.88rem; font-weight: 800; color: var(--cm-ink); flex-shrink: 0; }
    .cta {
      width: 100%; height: 56px; margin-top: 0.35rem; border: 0; border-radius: 16px;
      background: var(--cm-blue); color: var(--cm-on-blue); font-size: 1.05rem; font-weight: 800;
    }
  `
})
export class ListPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly lists = inject(InfoListRegistryService);

  private readonly idParam = toSignal(
    this.route.queryParamMap.pipe(map((q) => q.get('id') ?? '')),
    { initialValue: this.route.snapshot.queryParamMap.get('id') ?? '' }
  );

  readonly list = signal<ListDef | null>(null);

  constructor() {
    effect(
      () => {
        const id = this.idParam();
        const def = this.lists.get(id);
        if (!def) {
          this.list.set(null);
          void this.router.navigateByUrl('/tabs/services', { replaceUrl: true });
          return;
        }
        this.list.set(def);
      },
      { allowSignalWrites: true }
    );
  }

  goBack(): void {
    if (window.history.length > 1) {
      this.location.back();
      return;
    }
    void this.router.navigateByUrl('/tabs/services');
  }

  onRow(it: ListRowData): void {
    if (!it.successTitle) return;
    void this.router.navigate(['/confirm'], {
      state: {
        title: it.successTitle,
        body: it.successBody ?? '',
        ref: this.ref()
      }
    });
  }

  onCta(): void {
    const l = this.list();
    if (!l?.ctaSuccessTitle) return;
    void this.router.navigate(['/confirm'], {
      state: {
        title: l.ctaSuccessTitle,
        body: l.ctaSuccessBody ?? '',
        ref: this.ref()
      }
    });
  }

  private ref(): string {
    return 'CM' + Math.floor(100000 + Math.random() * 899999);
  }
}
