import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { ShellService } from './shell-service.model';

/** Max tuiles affichées (inclut le bouton « Voir plus »). */
const GRID_CAP = 8;

/**
 * Grille de services — présente uniquement des ShellService.
 * Au plus 7 services + « Voir plus » ; le clic ouvre la page Services.
 */
@Component({
  standalone: true,
  selector: 'p2-service-grid',
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    <section class="cm-card block">
      <div class="cm-section-title">
        <span>{{ title ?? ('shell.services.title' | t) }}</span>
        @if (seeAllRoute) {
          <a [routerLink]="seeAllRoute" class="link">{{ 'shell.services.seeAll' | t }}</a>
        }
      </div>
      <div class="apps">
        @for (s of shown(); track s.id) {
          <button
            type="button"
            class="app"
            [routerLink]="s.route || null"
            [queryParams]="s.queryParams || null"
            [disabled]="!s.route || s.enabled === false"
          >
            <span class="app-icon"><ion-icon [name]="s.icon" /></span>
            <span>{{ s.label | t }}</span>
          </button>
        }
        @if (hasMore() && seeAllRoute) {
          <button type="button" class="app" [routerLink]="seeAllRoute">
            <span class="app-icon more"><ion-icon name="apps-outline" /></span>
            <span>{{ 'shell.services.seeMore' | t }}</span>
          </button>
        }
      </div>
    </section>
  `,
  styles: `
    .block { margin: 0 0.875rem 1rem; border-radius: 10px; }
    .link { color: var(--cm-link); text-decoration: none; font-size: 0.81rem; font-weight: 800; }
    .apps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.875rem 0.375rem; }
    .app {
      border: 0; background: transparent; display: flex; flex-direction: column; align-items: center;
      gap: 0.45rem; font-size: 0.66rem; font-weight: 600; color: #3c4a54; text-align: center;
      line-height: 1.25; min-height: 44px;
    }
    .app:disabled { opacity: 0.5; }
    .app-icon {
      width: 100%; aspect-ratio: 1; border-radius: 10px; background: var(--cm-canvas);
      color: var(--cm-ink); display: grid; place-items: center; font-size: 1.5rem;
    }
    .app-icon.more {
      border: 1.5px dashed #d3dfe7; background: #fff; color: var(--cm-link);
    }
  `
})
export class ServiceGridComponent {
  /** Surcharge optionnelle ; sinon clé i18n `shell.services.title`. */
  @Input() title: string | null = null;
  @Input() seeAllRoute: string | null = '/tabs/services';
  @Input() set services(value: ShellService[]) {
    this.all = (value || [])
      .filter((s) => s.enabled !== false && s.id !== 'all')
      .slice()
      .sort((a, b) => a.order - b.order);
  }

  @Output() readonly select = new EventEmitter<ShellService>();

  private all: ShellService[] = [];

  shown(): ShellService[] {
    if (this.all.length <= GRID_CAP - 1) {
      return this.all;
    }
    return this.all.slice(0, GRID_CAP - 1);
  }

  hasMore(): boolean {
    return this.all.length > GRID_CAP - 1;
  }
}
