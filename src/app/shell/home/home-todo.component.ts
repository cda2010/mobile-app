import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PartyActionsService } from '../../core/inbox/party-actions.service';
import { ClientAccountsService } from '../../core/accounts/client-accounts.service';

interface TodoItem {
  id: string;
  icon: string;
  title: string;
  sub: string;
  route: string;
}

/** Carte « À faire » — inbox backend (party_action) pour le client connecté. */
@Component({
  standalone: true,
  selector: 'p2-home-todo',
  imports: [IonicModule, RouterLink, TranslatePipe],
  template: `
    @if (items().length) {
      <section class="todo">
        <div class="head">
          <span class="label">{{ 'À faire' | t }}</span>
          <span class="badge">{{ items().length }}</span>
        </div>
        <div class="list">
          @for (it of items(); track it.id) {
            <a class="row" [routerLink]="it.route">
              <span class="ico"><ion-icon [name]="it.icon" /></span>
              <span class="txt">
                <strong>{{ it.title | t }}</strong>
                <small>{{ it.sub | t }}</small>
              </span>
              <ion-icon name="chevron-forward" class="chev" />
            </a>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .todo { margin: 0 0.875rem 1rem; }
    .head {
      display: flex; align-items: center; gap: 0.45rem;
      margin-bottom: 0.5rem; padding: 0 0.15rem;
    }
    .label {
      font-size: 0.72rem; font-weight: 800; letter-spacing: 0.06em;
      text-transform: uppercase; color: var(--cm-label);
    }
    .badge {
      min-width: 1.25rem; height: 1.25rem; padding: 0 0.35rem; border-radius: 999px;
      background: #e53935; color: #fff; font-size: 0.68rem; font-weight: 800;
      display: inline-grid; place-items: center;
    }
    .list {
      background: #fff; border: 1px solid var(--cm-line); border-radius: 16px;
      overflow: hidden;
    }
    .row {
      display: flex; align-items: center; gap: 0.75rem;
      padding: 0.8rem 0.9rem; text-decoration: none; color: inherit;
      border-bottom: 1px solid var(--cm-line-soft);
    }
    .row:last-child { border-bottom: 0; }
    .ico {
      width: 38px; height: 38px; border-radius: 12px; flex: none;
      background: #fff3e0; color: #ef6c00; display: grid; place-items: center;
      font-size: 1.15rem;
    }
    .txt { flex: 1; min-width: 0; }
    .txt strong {
      display: block; font-size: 0.88rem; font-weight: 800; color: var(--cm-ink);
    }
    .txt small {
      display: block; margin-top: 0.12rem; font-size: 0.72rem; font-weight: 600;
      color: var(--cm-label);
    }
    .chev { color: var(--cm-faint); font-size: 1rem; }
  `
})
export class HomeTodoComponent implements OnInit {
  private readonly inbox = inject(PartyActionsService);
  private readonly accounts = inject(ClientAccountsService);

  readonly items = computed((): TodoItem[] =>
    this.inbox.actions().map((a) => ({
      id: a.id,
      icon: a.icon?.trim() || 'alert-circle-outline',
      title: a.title,
      sub: a.subtitle?.trim() || a.actionType,
      route: a.route?.trim() || '/tabs/home'
    }))
  );

  async ngOnInit(): Promise<void> {
    await this.accounts.load().catch(() => undefined);
    await this.inbox.ensureLoaded();
  }
}
