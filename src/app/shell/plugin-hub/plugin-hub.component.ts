import { Component, Input, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { PluginManagerService } from '../../core/plugin/plugin-manager.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/**
 * Hub générique — affiche le `menu()` d’un plugin.
 * Le shell ne connaît pas le métier : uniquement id + chrome.
 */
@Component({
  standalone: true,
  selector: 'p2-plugin-hub',
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    <ion-content [fullscreen]="true">
      <header class="cm-gradient pattern head">
        <button
          type="button"
          class="back"
          [routerLink]="backRoute"
          [attr.aria-label]="'Retour' | t"
        >
          <ion-icon name="arrow-back" />
        </button>
        <h1>{{ title() | t }}</h1>
        @if (subtitle) {
          <p>{{ subtitle | t }}</p>
        }
        @if (badge) {
          <div class="badge">
            <ion-icon [name]="badgeIcon" />
            <span>{{ badge | t }}</span>
          </div>
        }
      </header>

      <div class="body">
        <div class="cm-card group">
          @for (item of items(); track item.id || item.route; let last = $last) {
            <a
              class="row"
              [class.last]="last"
              [routerLink]="item.route"
            >
              <span class="icon"><ion-icon [name]="item.icon" /></span>
              <span class="txt">
                <strong>{{ item.label | t }}</strong>
                @if (item.sub) {
                  <small>{{ item.sub | t }}</small>
                }
              </span>
              <ion-icon name="chevron-forward-outline" color="medium" />
            </a>
          }
        </div>
      </div>
    </ion-content>
  `,
  styles: `
    .head {
      padding: calc(1.2rem + env(safe-area-inset-top)) 1.25rem 1.4rem;
    }
    .back {
      width: 40px; height: 40px; border-radius: 20px; border: 0;
      background: rgba(255,255,255,0.14); color: #fff;
      display: grid; place-items: center; font-size: 1.15rem;
    }
    h1 {
      margin: 1rem 0 0; font-size: 1.55rem; font-weight: 800;
      letter-spacing: -0.03em; color: #fff;
    }
    p {
      margin: 0.35rem 0 0; opacity: 0.82; font-weight: 500; font-size: 0.8rem; line-height: 1.4;
    }
    .badge {
      margin-top: 1rem; display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.4rem 0.75rem; border-radius: 999px; background: rgba(255,255,255,0.16);
      font-size: 0.72rem; font-weight: 800; color: #fff;
    }
    .badge ion-icon { font-size: 0.95rem; color: var(--cm-accent); }
    .body { padding: 1.15rem 1.25rem calc(2rem + env(safe-area-inset-bottom)); }
    .group { padding: 0.2rem 0.35rem; border-radius: 18px; }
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
  `
})
export class PluginHubComponent {
  private readonly plugins = inject(PluginManagerService);

  @Input({ required: true }) pluginId!: string;
  @Input() subtitle = '';
  @Input() badge = '';
  @Input() badgeIcon = 'checkmark-circle';
  @Input() backRoute = '/tabs/services';

  readonly title = computed(() => this.plugins.get(this.pluginId)?.name ?? '');

  readonly items = computed(() => {
    const menu = this.plugins.get(this.pluginId)?.menu() ?? [];
    return menu.slice().sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  });
}
