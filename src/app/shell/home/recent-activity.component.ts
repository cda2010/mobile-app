import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

export interface RecentActivityItem {
  id?: string;
  title: string;
  sub: string;
  amount: string;
  icon: string;
  inflow?: boolean;
}

@Component({
  standalone: true,
  selector: 'p2-recent-activity',
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    <section class="cm-card block activity">
      <div class="cm-section-title">
        <span>{{ title | t }}</span>
        @if (historyRoute) {
          <a [routerLink]="historyRoute" class="link">{{ 'Historique' | t }}</a>
        }
      </div>

      @if (loading) {
        <div class="state">
          <ion-spinner name="crescent" />
        </div>
      } @else if (!items.length) {
        <p class="state muted">{{ emptyLabel | t }}</p>
      } @else {
        @for (item of items; track item.id || item.title + item.sub) {
          <div class="cm-tx-row">
            <div class="tx-icon" [class.in]="item.inflow"><ion-icon [name]="item.icon" /></div>
            <div class="meta">
              <strong>{{ item.title | t }}</strong>
              <div class="cm-muted">{{ item.sub | t }}</div>
            </div>
            <div [class]="item.inflow ? 'cm-amount-pos' : 'cm-amount-neg'">{{ item.amount }}</div>
          </div>
        }
      }
    </section>
  `,
  styles: `
    .block { margin: 0 0.875rem 1rem; border-radius: 10px; }
    .activity { padding: 0.375rem 1rem 0.5rem; }
    .activity .cm-section-title { padding: 0.75rem 0 0.15rem; margin-bottom: 0; }
    .link { color: var(--cm-link); text-decoration: none; font-size: 0.81rem; font-weight: 800; }
    .tx-icon {
      width: 42px; height: 42px; border-radius: 14px; background: var(--cm-canvas);
      color: var(--cm-ink); display: grid; place-items: center; font-size: 1.3rem; flex-shrink: 0;
    }
    .tx-icon.in { background: var(--cm-mint-soft); color: var(--cm-mint); }
    .meta { flex: 1; min-width: 0; }
    .meta strong {
      display: block; font-size: 0.9rem; color: var(--cm-ink); letter-spacing: -0.01em;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .cm-muted { font-size: 0.75rem; font-weight: 500; color: var(--cm-faint); margin-top: 0.1rem; }
    .state {
      display: flex; align-items: center; justify-content: center;
      min-height: 4.5rem; padding: 0.75rem 0 1rem;
    }
    .state.muted {
      margin: 0; font-size: 0.82rem; font-weight: 600; color: var(--cm-faint); text-align: center;
    }
  `
})
export class RecentActivityComponent {
  @Input() title = 'Activité récente';
  @Input() historyRoute: string | null = '/tabs/history';
  @Input() items: RecentActivityItem[] = [];
  @Input() loading = false;
  @Input() emptyLabel = 'Aucune opération récente.';
}
