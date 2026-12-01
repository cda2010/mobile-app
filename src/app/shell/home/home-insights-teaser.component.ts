import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../core/coris-data/format';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { InsightsService } from '../../plugins/insights/insights.service';

/** Teaser Insights — une ligne sous les services. */
@Component({
  standalone: true,
  selector: 'p2-insights-teaser',
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    <a class="teaser" routerLink="/insights">
      <span class="ico"><ion-icon name="analytics-outline" /></span>
      <span class="txt">
        <strong>{{ 'Ce mois' | t }} · {{ fcfa(total()) }}</strong>
        <small [class.up]="isUp()" [class.down]="!isUp()">
          {{ changeLabel() }}
        </small>
      </span>
      <ion-icon name="chevron-forward" class="chev" />
    </a>
  `,
  styles: `
    .teaser {
      display: flex; align-items: center; gap: 0.75rem;
      margin: 0 0.875rem 1rem; padding: 0.85rem 0.95rem;
      border-radius: 14px; background: #fff; border: 1px solid var(--cm-line);
      text-decoration: none; color: inherit;
    }
    .ico {
      width: 38px; height: 38px; border-radius: 12px; flex: none;
      background: var(--cm-canvas); color: var(--cm-blue);
      display: grid; place-items: center; font-size: 1.2rem;
    }
    .txt { flex: 1; min-width: 0; }
    .txt strong {
      display: block; font-size: 0.88rem; font-weight: 800; color: var(--cm-ink);
    }
    .txt small {
      display: block; margin-top: 0.12rem; font-size: 0.72rem; font-weight: 700;
    }
    .txt small.up { color: #c62828; }
    .txt small.down { color: var(--cm-mint, #0d9488); }
    .chev { color: var(--cm-faint); font-size: 1rem; }
  `
})
export class InsightsTeaserComponent {
  private readonly insights = inject(InsightsService);

  readonly total = this.insights.total;
  readonly isUp = this.insights.isUp;

  readonly changeLabel = computed(() => {
    const pct = Math.abs(this.insights.changePercent());
    const dir = this.insights.isUp() ? '+' : '−';
    return `${dir}${pct} % vs mois dernier`;
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
