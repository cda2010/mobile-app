import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PluginManagerService } from '../../core/plugin/plugin-manager.service';
import { FirstOpTutorialService } from '../first-op-tutorial/first-op-tutorial.service';
import { Router } from '@angular/router';
import type { ShellProfileEntry } from '../services/shell-service.model';

/** Profil — aligné Shell.dc.html ; lignes plugin + Langue shell-native. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    <ion-content [fullscreen]="true">
      <header class="cm-gradient pattern head">
        <div class="id">
          <div class="avatar">{{ initial }}</div>
          <div class="meta">
            <div class="name">{{ displayName }}</div>
            <div class="phone">+226 70 12 34 56</div>
            <div class="badge">
              <ion-icon name="checkmark-circle" />
              <span>{{ 'Niveau 2 vérifié' | t }}</span>
            </div>
          </div>
        </div>
      </header>

      <div class="body">
        <div class="card">
          @for (item of items(); track item.id; let last = $last) {
            <button
              type="button"
              class="row"
              [class.last]="last"
              [class.danger]="item.logout"
              [routerLink]="item.route || null"
              [queryParams]="item.queryParams || null"
              [disabled]="!item.route && !item.logout && item.id !== 'language' && item.id !== 'first-op-tutorial'"
              (click)="onRow(item)"
            >
              <span class="icon" [class.danger]="item.logout">
                <ion-icon [name]="item.icon" />
              </span>
              <span class="label">{{ item.label | t }}</span>
              @if (item.value) {
                <span class="value">{{ item.value | t }}</span>
              }
              @if (!item.logout) {
                <ion-icon name="chevron-forward" class="chev" />
              }
            </button>
          }
        </div>
      </div>
    </ion-content>
  `,
  styles: `
    .head {
      padding: calc(52px + env(safe-area-inset-top)) 1.25rem 1.5rem;
    }
    .id {
      display: flex;
      align-items: center;
      gap: 0.875rem;
    }
    .avatar {
      width: 62px;
      height: 62px;
      border-radius: 50%;
      background: var(--cm-accent);
      color: var(--cm-ink);
      display: grid;
      place-items: center;
      font-size: 1.3rem;
      font-weight: 800;
      flex: none;
    }
    .meta { min-width: 0; }
    .name {
      font-size: 1.25rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #fff;
      line-height: 1.15;
    }
    .phone {
      margin-top: 0.2rem;
      font-size: 0.78rem;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.74);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      margin-top: 0.45rem;
      padding: 0.3rem 0.65rem;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
      font-size: 0.7rem;
      font-weight: 800;
      color: #fff;
    }
    .badge ion-icon {
      font-size: 0.95rem;
      color: var(--cm-accent);
    }
    .body {
      padding: 1.25rem 1.25rem calc(108px + env(safe-area-inset-bottom));
      background: var(--cm-canvas);
      min-height: 100%;
    }
    .card {
      border: 1px solid var(--cm-line);
      border-radius: 18px;
      overflow: hidden;
      background: #fff;
    }
    .row {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.8rem;
      padding: 0.875rem 0.95rem;
      min-height: 44px;
      border: 0;
      background: transparent;
      border-bottom: 1px solid var(--cm-line-soft);
      text-align: left;
    }
    .row.last { border-bottom: 0; }
    .row:disabled:not(.danger) { opacity: 0.55; }
    .icon {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      background: var(--cm-canvas);
      color: var(--cm-ink);
      display: grid;
      place-items: center;
      font-size: 1.2rem;
      flex: none;
    }
    .icon.danger {
      background: #fef3f2;
      color: var(--cm-debit);
    }
    .label {
      flex: 1;
      min-width: 0;
      font-size: 0.9rem;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--cm-ink);
    }
    .row.danger .label { color: var(--cm-debit); }
    .value {
      font-size: 0.8rem;
      font-weight: 600;
      color: #8b9ba7;
      flex: none;
    }
    .chev {
      font-size: 1.15rem;
      color: #bccbd6;
      flex: none;
    }
  `
})
export class ProfilePage {
  readonly auth = inject(AuthService);
  private readonly plugins = inject(PluginManagerService);
  private readonly i18n = inject(I18nService);
  private readonly firstOp = inject(FirstOpTutorialService);
  private readonly router = inject(Router);

  readonly items = computed(() => {
    const locale = this.i18n.locale();
    const shellLanguage: ShellProfileEntry = {
      id: 'language',
      label: this.i18n.t('shell.profile.language'),
      icon: 'language-outline',
      order: 30,
      value: this.i18n.t(`shell.profile.lang.${locale}`)
    };
    const tutorial: ShellProfileEntry = {
      id: 'first-op-tutorial',
      label: 'Revoir le tutoriel',
      icon: 'school-outline',
      order: 35,
      value: this.firstOp.done() ? 'Relancer' : 'Nouveau'
    };
    const fromPlugins = this.plugins.profileEntries();
    return [...fromPlugins, shellLanguage, tutorial].sort((a, b) => a.order - b.order);
  });

  onRow(item: ShellProfileEntry): void {
    if (item.logout) {
      this.auth.logout();
      return;
    }
    if (item.id === 'language') {
      void this.i18n.toggle();
      return;
    }
    if (item.id === 'first-op-tutorial') {
      this.firstOp.reset();
      void this.router.navigateByUrl('/tabs/transfer').then(() => {
        setTimeout(() => this.firstOp.start('transfer'), 120);
      });
    }
  }

  get displayName(): string {
    return this.auth.user()?.displayName ?? 'Aminata Traoré';
  }

  get initial(): string {
    return this.displayName
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }
}
