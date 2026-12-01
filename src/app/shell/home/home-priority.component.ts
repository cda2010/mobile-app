import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../core/coris-data/format';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Validation3dsService } from '../../plugins/validation-3ds/validation-3ds.service';

/** Bannière urgente 3DS — au-dessus des services si paiement PENDING. */
@Component({
  standalone: true,
  selector: 'p2-home-priority',
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    @if (pending(); as p) {
      <a
        class="prio"
        [routerLink]="'/validation-3ds'"
        [queryParams]="{ id: p.id }"
      >
        <span class="ico"><ion-icon name="shield-checkmark" /></span>
        <span class="txt">
          <strong>{{ 'Validation requise' | t }}</strong>
          <small>
            {{ p.merchant }} · {{ fcfa(p.amount) }}
            @if (count() > 1) {
              · {{ count() }} {{ 'en attente' | t }}
            }
          </small>
        </span>
        <span class="go">{{ 'Valider' | t }}</span>
      </a>
    }
  `,
  styles: `
    .prio {
      display: flex; align-items: center; gap: 0.75rem;
      margin: 0 0.875rem 0.85rem; padding: 0.85rem 0.95rem;
      border-radius: 14px; text-decoration: none;
      background: linear-gradient(135deg, #b71c1c 0%, #e53935 100%);
      color: #fff; box-shadow: 0 6px 18px rgba(183, 28, 28, 0.28);
    }
    .ico {
      width: 40px; height: 40px; border-radius: 12px; flex: none;
      background: rgba(255,255,255,0.18); display: grid; place-items: center;
      font-size: 1.25rem;
    }
    .txt { flex: 1; min-width: 0; }
    .txt strong {
      display: block; font-size: 0.9rem; font-weight: 800; letter-spacing: -0.01em;
    }
    .txt small {
      display: block; margin-top: 0.15rem; font-size: 0.72rem; font-weight: 600;
      opacity: 0.9; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .go {
      flex: none; padding: 0.4rem 0.75rem; border-radius: 999px;
      background: #fff; color: #b71c1c; font-size: 0.72rem; font-weight: 800;
    }
  `
})
export class HomePriorityComponent {
  private readonly store = inject(Validation3dsService);

  readonly count = this.store.pendingCount;
  readonly pending = computed(() => this.store.pending()[0] ?? null);

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
