import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../core/i18n/i18n.service';
import { PluginManagerService } from '../../core/plugin/plugin-manager.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/** Services — Shell.dc.html serviceGroups, alimenté par le registry plugins. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  template: `
    <ion-content [fullscreen]="true">
      <header class="cm-gradient pattern head">
        <h1>{{ 'Services' | t }}</h1>
        <p>{{ 'Les modules activés sur votre compte.' | t }}</p>
        <div class="level">
          <ion-icon name="shield-checkmark" />
          <div>
            <div class="kicker">{{ 'Niveau de compte' | t }}</div>
            <div class="val">{{ 'Niveau 2 vérifié · 15 services actifs' | t }}</div>
          </div>
        </div>
      </header>

      <div class="body">
        <div class="search-box">
          <ion-icon name="search-outline" />
          <ion-input
            type="search"
            [ngModel]="query()"
            (ngModelChange)="query.set($event ?? '')"
            [placeholder]="'Rechercher un service' | t"
            [clearInput]="true"
          />
        </div>

        @for (g of groups(); track g.title) {
          <h3>{{ g.title | t }}</h3>
          <div class="cm-card group">
            @for (s of g.items; track s.id; let last = $last) {
              <a
                class="row"
                [class.last]="last"
                [routerLink]="s.route"
                [queryParams]="s.queryParams || null"
              >
                <span class="icon"><ion-icon [name]="s.icon" /></span>
                <span class="txt">
                  <strong>{{ s.label | t }}</strong>
                  <small>{{ s.sub | t }}</small>
                </span>
                <ion-icon name="chevron-forward-outline" color="medium" />
              </a>
            }
          </div>
        }

        @if (groups().length === 0) {
          <div class="empty">
            <ion-icon name="search-outline" />
            <strong>{{ 'Aucun service trouvé' | t }}</strong>
            <small>{{ 'Essayez un autre mot-clé.' | t }}</small>
          </div>
        }
      </div>
    </ion-content>
  `,
  styles: `
    .head { padding: calc(1.2rem + env(safe-area-inset-top)) 1.25rem 1.4rem; }
    h1 { margin: 0; font-size: 1.55rem; font-weight: 800; letter-spacing: -0.03em; }
    p { margin: 0.35rem 0 0; opacity: 0.82; font-weight: 500; font-size: 0.8rem; }
    .level {
      margin-top: 1rem; display: flex; align-items: center; gap: 0.75rem;
      padding: 0.75rem 0.9rem; border-radius: 14px; background: rgba(255,255,255,0.14);
    }
    .level ion-icon { font-size: 1.35rem; color: var(--cm-accent); }
    .kicker { font-size: 0.68rem; font-weight: 800; opacity: 0.75; text-transform: uppercase; letter-spacing: 0.04em; }
    .val { font-size: 0.88rem; font-weight: 800; margin-top: 0.1rem; }
    .body { padding: 1.15rem 1.25rem calc(96px + env(safe-area-inset-bottom)); }
    .search-box {
      display: flex; align-items: center; gap: 0.55rem; min-height: 48px;
      padding: 0.35rem 0.85rem 0.35rem 0.95rem; border-radius: 14px;
      background: var(--cm-canvas, #f3f6f8); border: 1.5px solid var(--cm-line);
      margin-bottom: 1rem; transition: border-color 0.15s ease, background 0.15s ease;
    }
    .search-box:focus-within {
      background: #fff;
      border-color: color-mix(in srgb, var(--cm-blue) 55%, var(--cm-line));
    }
    .search-box ion-icon { color: var(--cm-dim); font-size: 1.15rem; flex: none; }
    .search-box ion-input {
      flex: 1; --padding-start: 0; --padding-end: 0;
      font-size: 0.92rem; font-weight: 600;
    }
    h3 {
      margin: 0.35rem 0 0.55rem; font-size: 0.75rem; font-weight: 800;
      letter-spacing: 0.06em; text-transform: uppercase; color: var(--cm-label);
    }
    .group { padding: 0.2rem 0.35rem; border-radius: 18px; margin-bottom: 1.1rem; }
    .row {
      width: 100%; display: flex; align-items: center; gap: 0.85rem;
      padding: 0.85rem 0.5rem; text-decoration: none;
      border-bottom: 1px solid var(--cm-line-soft); text-align: left;
    }
    .row.last { border-bottom: 0; }
    .icon {
      width: 42px; height: 42px; border-radius: 14px; background: var(--cm-canvas);
      color: var(--cm-ink); display: grid; place-items: center; font-size: 1.2rem; flex-shrink: 0;
    }
    .txt { flex: 1; min-width: 0; }
    .txt strong { display: block; font-size: 0.92rem; font-weight: 700; color: var(--cm-ink); }
    .txt small { display: block; margin-top: 0.15rem; font-size: 0.72rem; color: var(--cm-label); font-weight: 600; }
    .empty {
      display: flex; flex-direction: column; align-items: center; text-align: center;
      padding: 2.5rem 1rem 1rem; color: var(--cm-label);
    }
    .empty ion-icon { font-size: 2rem; color: var(--cm-faint); margin-bottom: 0.75rem; }
    .empty strong { font-size: 0.95rem; font-weight: 800; color: var(--cm-ink); }
    .empty small { margin-top: 0.35rem; font-size: 0.78rem; font-weight: 500; line-height: 1.4; }
  `
})
export class ServicesPage {
  private readonly plugins = inject(PluginManagerService);
  private readonly i18n = inject(I18nService);

  readonly query = signal('');

  readonly groups = computed(() => {
    const q = this.query().trim().toLowerCase();
    const all = this.plugins.serviceGroups();
    if (!q) return all;

    // Relire la locale pour invalider le computed au changement de langue.
    this.i18n.locale();

    return all
      .map((g) => ({
        title: g.title,
        items: g.items.filter((s) => {
          const haystack = [g.title, s.label, s.sub ?? '']
            .map((k) => this.i18n.t(k).toLowerCase())
            .join(' ');
          return haystack.includes(q);
        })
      }))
      .filter((g) => g.items.length > 0);
  });
}
