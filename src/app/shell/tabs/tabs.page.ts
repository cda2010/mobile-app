import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { PluginManagerService } from '../../core/plugin/plugin-manager.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/**
 * Tabs — barre blanche avec encoche centrale + FAB bleu (mock Shell).
 * Composition = SHELL_TABS + plugins.tabs() (order / fab).
 */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom" class="cm-tabs">
        <svg class="cm-tab-curve" viewBox="0 0 375 72" preserveAspectRatio="none" aria-hidden="true">
          <path
            class="cm-tab-fill"
            d="M0 16 H128.5
               C141 16 147.5 16 154 24.5
               C162.5 36 172 48 187.5 48
               C203 48 212.5 36 221 24.5
               C227.5 16 234 16 246.5 16
               H375 V72 H0 Z"
          />
        </svg>

        @for (t of leftTabs(); track t.id) {
          <ion-tab-button [tab]="t.id" [href]="t.route">
            <ion-icon [name]="t.icon" />
            <ion-label>{{ t.label | t }}</ion-label>
          </ion-tab-button>
        }

        @if (fabTab(); as fab) {
          <ion-tab-button [tab]="fab.id" [href]="fab.route" class="cm-tab-fab-slot">
          </ion-tab-button>
        }

        @for (t of rightTabs(); track t.id) {
          <ion-tab-button [tab]="t.id" [href]="t.route">
            <ion-icon [name]="t.icon" />
            <ion-label>{{ t.label | t }}</ion-label>
          </ion-tab-button>
        }
      </ion-tab-bar>
    </ion-tabs>

    @if (fabTab(); as fab) {
      <a
        class="cm-services-fab"
        [routerLink]="fab.route"
        routerLinkActive="on"
        [attr.aria-label]="fab.label | t"
      >
        <ion-icon [name]="fab.icon" />
      </a>
    }
  `,
  styles: `
    .cm-tabs {
      --background: transparent;
      position: relative;
      overflow: visible;
      height: calc(74px + env(safe-area-inset-bottom));
      padding: 0 0 env(safe-area-inset-bottom);
      border: 0;
      box-shadow: none;
      contain: none;
    }

    .cm-tab-curve {
      position: absolute;
      left: 0;
      right: 0;
      top: 0;
      width: 100%;
      height: calc(100% - env(safe-area-inset-bottom));
      min-height: 74px;
      pointer-events: none;
      z-index: 0;
      filter: drop-shadow(0 -1px 0 rgba(6, 40, 58, 0.06))
              drop-shadow(0 -6px 16px rgba(6, 40, 58, 0.08));
    }

    .cm-tab-fill {
      fill: #fff;
    }

    ion-tab-button {
      position: relative;
      z-index: 1;
      --background: transparent;
      --color: #94a5b1;
      --color-selected: var(--cm-blue);
      --padding-top: 16px;
      --padding-bottom: 8px;
      font-size: 0.65rem;
      font-weight: 700;
      max-width: none;
    }

    ion-tab-button ion-icon {
      font-size: 1.3rem;
      margin-bottom: 2px;
    }

    ion-tab-button ion-label {
      margin-top: 0;
      line-height: 1.1;
    }

    ion-tab-button.cm-tab-fab-slot {
      --color: transparent;
      --color-selected: transparent;
      pointer-events: none;
      min-width: 72px;
    }

    .cm-services-fab {
      position: fixed;
      left: 50%;
      bottom: calc(22px + env(safe-area-inset-bottom));
      transform: translateX(-50%);
      z-index: 10050;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(165deg, #2bb8ef 0%, #009FE3 48%, #0079AD 100%);
      display: grid;
      place-items: center;
      border: 0;
      box-shadow:
        0 8px 18px rgba(0, 159, 227, 0.42),
        0 2px 6px rgba(0, 114, 173, 0.28);
      text-decoration: none;
    }

    .cm-services-fab ion-icon {
      font-size: 1.5rem;
      color: #fff;
    }

    .cm-services-fab.on {
      box-shadow:
        0 10px 22px rgba(0, 159, 227, 0.5),
        0 2px 8px rgba(0, 114, 173, 0.32);
    }

    .cm-services-fab:active {
      transform: translateX(-50%) scale(0.96);
    }
  `
})
export class TabsPage {
  private readonly plugins = inject(PluginManagerService);

  readonly fabTab = computed(() => this.plugins.tabs().find((t) => t.fab) ?? null);

  readonly leftTabs = computed(() => {
    const fab = this.fabTab();
    const fabOrder = fab?.order ?? 50;
    return this.plugins.tabs().filter((t) => !t.fab && t.order < fabOrder);
  });

  readonly rightTabs = computed(() => {
    const fab = this.fabTab();
    const fabOrder = fab?.order ?? 50;
    return this.plugins.tabs().filter((t) => !t.fab && t.order > fabOrder);
  });
}
