import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { ClientAccountsService } from '../../core/accounts/client-accounts.service';
import { formatFcfa } from '../../core/coris-data/format';
import { mapGatewayTx } from '../../core/coris-data/gateway-tx.mapper';
import { QUICK_MAX, QUICK_MIN } from '../../core/coris-data/quick-actions';
import { Payment2ApiClient } from '../../core/api/payment2-api.client';
import { AuthService } from '../../core/auth/auth.service';
import { QuickActionsService } from '../../core/quick-actions/quick-actions.service';
import { PluginManagerService } from '../../core/plugin/plugin-manager.service';
import {
  CapabilityRegistryService,
  type CapabilityAccountAction
} from '../../core/plugin/capability-registry.service';
import { PluginLauncherService } from '../../core/plugin/plugin-launcher.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { ServiceGridComponent } from '../services/service-grid.component';
import { QuickActionsComponent } from '../quick-actions/quick-actions.component';
import { AccountSwitcherComponent } from '../account-switcher/account-switcher.component';
import { RecentActivityComponent, RecentActivityItem } from './recent-activity.component';
import { HomePriorityComponent } from './home-priority.component';
import { HomeTodoComponent } from './home-todo.component';
import { InsightsTeaserComponent } from './home-insights-teaser.component';

/**
 * Accueil — composition Shell CDC :
 * WalletSummary + QuickActions + AccountSwitcher + ServiceGrid + RecentActivity
 */
@Component({
  standalone: true,
  imports: [
    IonicModule,
    NgComponentOutlet,
    RouterLink,
    QuickActionsComponent,
    AccountSwitcherComponent,
    HomePriorityComponent,
    ServiceGridComponent,
    HomeTodoComponent,
    InsightsTeaserComponent,
    RecentActivityComponent,
    TranslatePipe
  ],
  template: `
    <ion-header class="ion-no-border home-header">
      <div class="top-fixed">
        <header class="cm-gradient pattern banner">
          <div class="banner-top">
            <div class="id">
              <div class="avatar">{{ initials() }}</div>
              <div class="who">
                <div class="hello">{{ 'Bonjour' | t }}</div>
                <div class="name">{{ displayName() }}</div>
              </div>
            </div>
            <img class="logo" src="assets/coris-logo.png" alt="Coris Money" />
            <button
              type="button"
              class="bell"
              [attr.aria-label]="'Notifications' | t"
              routerLink="/list"
              [queryParams]="{ id: 'notifications' }"
            >
              <ion-icon name="notifications-outline" />
              <span></span>
            </button>
          </div>

          <button type="button" class="acct-pill" (click)="sheetOpen.set(!sheetOpen())">
            {{ current()?.name || '—' | t }}
            <ion-icon name="chevron-down-outline" />
          </button>

          <div class="balance-row">
            <div class="balance">
              {{ masked() ? '••• •••' : formatAmount(current()?.amount ?? 0) }}
            </div>
            <span class="cur">FCFA</span>
            <button
              type="button"
              class="eye"
              (click)="masked.set(!masked())"
              [attr.aria-label]="'Masquer le solde' | t"
            >
              <ion-icon [name]="masked() ? 'eye-outline' : 'eye-off-outline'" />
            </button>
          </div>

          <div class="meta-pill">
            <ion-icon [name]="current()?.metaIcon || 'information-circle-outline'" />
            {{ current()?.meta || '' | t }}
          </div>
        </header>

        <p2-quick-actions
          [actions]="quick.actions()"
          [slide]="quick.needsSlide()"
          (edit)="quickEditOpen.set(true)"
        />

        <p2-account-switcher
          [accounts]="accounts()"
          [selectedIndex]="acctIndex()"
          (selectedIndexChange)="selectAccount($event)"
        />
      </div>
    </ion-header>

    <ion-content>
      <div class="home">
        <p2-home-priority />
        <p2-service-grid [services]="homeServices()" />
        @for (w of homeWidgets(); track w.id) {
          <ng-container [ngComponentOutlet]="w.component" />
        }
        <p2-home-todo />
        <p2-insights-teaser />
        <p2-recent-activity
          [items]="recent()"
          [loading]="recentLoading()"
          [emptyLabel]="recentError() || 'Aucune opération récente.'"
        />
      </div>
    </ion-content>

    @if (sheetOpen()) {
      <div class="sheet-bg" (click)="closeSheets()"></div>
      <div class="sheet" (click)="$event.stopPropagation()">
        <div class="sheet-head">
          <div>
            <h3>{{ 'Mes comptes' | t }}</h3>
            <p>{{ 'Le compte Défaut sert à l’ouverture et aux paiements qui n’en nomment pas un autre.' | t }}</p>
          </div>
          <button
            type="button"
            class="sheet-close"
            [attr.aria-label]="'Fermer' | t"
            (click)="closeSheets()"
          >
            <ion-icon name="close-outline" />
          </button>
        </div>
        @if (accountsLoading()) {
          <p class="sheet-empty">{{ 'Chargement des comptes…' | t }}</p>
        } @else if (!accounts().length) {
          <p class="sheet-empty">
            {{ accountsError() || ('Aucun compte alias pour cet utilisateur' | t) }}
          </p>
        }
        @if (defautErreur()) {
          <p class="sheet-empty">{{ defautErreur() }}</p>
        }
        @for (a of accounts(); track a.id; let i = $index) {
          <div class="sheet-row" [class.on]="acctIndex() === i">
            <button type="button" class="sheet-pick" (click)="selectAccount(i); closeSheets()">
              <span class="si"><ion-icon [name]="a.icon" /></span>
              <span class="st">
                <strong>{{ a.name | t }}</strong>
                <small>{{ a.sub | t }}</small>
              </span>
              <ion-icon
                class="check"
                [name]="acctIndex() === i ? 'radio-button-on' : 'radio-button-off'"
                [class.on]="acctIndex() === i"
              />
            </button>
            @if (a.defaut) {
              <small class="ok defaut-tag">Défaut</small>
            } @else {
              <button type="button" class="defaut" (click)="definirDefaut(a, $event)">Définir</button>
            }
          </div>
        }
        @for (action of accountActions(); track action.productCode) {
          <button type="button" class="add-acct" (click)="runAccountAction(action)">
            <ion-icon [name]="action.icon" />
            {{ action.label | t }}
          </button>
        }
      </div>
    }

    @if (quickEditOpen()) {
      <div class="sheet-bg" (click)="closeSheets()"></div>
      <div class="sheet quick-sheet" (click)="$event.stopPropagation()">
        <div class="sheet-head">
          <div>
            <h3>{{ 'Actions rapides' | t }}</h3>
            <p>
              {{ quickCountLabel() }} · {{ 'Envoyer est obligatoire' | t }} ·
              {{ 'max' | t }} {{ maxQuick }}
            </p>
          </div>
          <button
            type="button"
            class="sheet-close"
            [attr.aria-label]="'Fermer' | t"
            (click)="closeSheets()"
          >
            <ion-icon name="close-outline" />
          </button>
        </div>

        <div class="qe-label">{{ "Sur l'accueil" | t }}</div>
        @for (a of quick.actions(); track a.id; let i = $index) {
          <div class="qe-row">
            <span class="si" [attr.data-tone]="a.tone"><ion-icon [name]="a.icon" /></span>
            <span class="st">
              <strong>{{ a.label | t }}</strong>
              @if (a.locked) {
                <small>{{ 'Obligatoire' | t }}</small>
              }
            </span>
            <div class="qe-ops">
              <button
                type="button"
                class="qe-btn"
                [attr.aria-label]="'Monter' | t"
                [disabled]="a.locked || i <= 1"
                (click)="quick.move(a.id, -1)"
              >
                <ion-icon name="chevron-up-outline" />
              </button>
              <button
                type="button"
                class="qe-btn"
                [attr.aria-label]="'Descendre' | t"
                [disabled]="a.locked || i >= quick.actions().length - 1"
                (click)="quick.move(a.id, 1)"
              >
                <ion-icon name="chevron-down-outline" />
              </button>
              <button
                type="button"
                class="qe-btn danger"
                [attr.aria-label]="'Retirer' | t"
                [disabled]="a.locked || !quick.canRemove()"
                (click)="quick.remove(a.id)"
              >
                <ion-icon name="trash-outline" />
              </button>
            </div>
          </div>
        }

        <div class="qe-label">{{ 'Ajouter' | t }}</div>
        @for (a of availableQuick(); track a.id) {
          <button
            type="button"
            class="qe-row pick"
            [disabled]="!quick.canAdd()"
            (click)="quick.add(a.id)"
          >
            <span class="si" [attr.data-tone]="a.tone"><ion-icon [name]="a.icon" /></span>
            <span class="st"><strong>{{ a.label | t }}</strong></span>
            <ion-icon name="add-circle-outline" class="qe-add" />
          </button>
        }
        @if (availableQuick().length === 0) {
          <p class="qe-empty">
            {{ 'Toutes les actions disponibles sont déjà ajoutées.' | t }}
          </p>
        }
      </div>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; }
    .home-header { z-index: 10; }
    .top-fixed { background: var(--cm-canvas); padding-bottom: 0.35rem; }
    .banner { padding: calc(12px + env(safe-area-inset-top)) 1.25rem 3.75rem; }
    .banner-top { display: flex; align-items: center; gap: 0.7rem; }
    .id { display: flex; align-items: center; gap: 0.7rem; flex: 1; min-width: 0; }
    .avatar {
      width: 42px; height: 42px; border-radius: 50%;
      background: var(--cm-accent); color: var(--cm-ink);
      display: grid; place-items: center; font-weight: 800; font-size: 0.94rem; flex: none;
    }
    .hello { font-size: 0.72rem; font-weight: 600; color: rgba(255,255,255,0.6); letter-spacing: 0.03em; }
    .name { font-size: 1rem; font-weight: 700; color: #fff; letter-spacing: -0.01em; }
    .logo {
      height: 36px; width: auto; max-width: 56px; object-fit: contain;
      margin-right: 0.15rem; background: transparent; padding: 0;
    }
    .bell {
      position: relative; width: 42px; height: 42px; border: 0; border-radius: 50%;
      background: rgba(255,255,255,0.12); color: #fff; display: grid; place-items: center;
      font-size: 1.3rem; flex: none;
    }
    .bell span {
      position: absolute; top: 9px; right: 10px; width: 8px; height: 8px; border-radius: 50%;
      background: var(--cm-accent); border: 1.5px solid var(--cm-blue-dark);
    }
    .acct-pill {
      margin-top: 1.75rem; display: inline-flex; align-items: center; gap: 0.3rem;
      border: 0; border-radius: 999px; background: rgba(255,255,255,0.14);
      color: #fff; padding: 0.375rem 0.7rem 0.375rem 0.75rem; font-weight: 700; font-size: 0.78rem;
    }
    .acct-pill ion-icon { font-size: 1.05rem; color: rgba(255,255,255,0.75); }
    .balance-row { display: flex; align-items: flex-end; gap: 0.5rem; margin-top: 0.75rem; }
    .balance {
      font-size: 2.625rem; font-weight: 800; letter-spacing: -0.035em; line-height: 1;
      color: #fff; font-variant-numeric: tabular-nums;
    }
    .cur { font-size: 1.06rem; font-weight: 700; color: rgba(255,255,255,0.6); padding-bottom: 0.25rem; }
    .eye {
      margin-left: auto; border: 0; background: transparent; color: rgba(255,255,255,0.7);
      font-size: 1.35rem; padding-bottom: 0.2rem;
    }
    .meta-pill {
      margin-top: 0.75rem; display: inline-flex; align-items: center; gap: 0.45rem;
      border-radius: 999px; background: rgba(255,255,255,0.1);
      padding: 0.5rem 0.75rem; font-size: 0.75rem; font-weight: 600; color: rgba(255,255,255,0.86);
    }
    .meta-pill ion-icon { color: var(--cm-accent); font-size: 1rem; }

    .home { padding: 0.65rem 0 calc(108px + env(safe-area-inset-bottom)); }

    .sheet-bg {
      position: fixed; inset: 0; background: rgba(6,40,58,0.45); z-index: 10100;
    }
    .sheet {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 10101;
      background: #fff; border-radius: 22px 22px 0 0;
      padding: 1.1rem 1.1rem calc(1.25rem + env(safe-area-inset-bottom));
      max-height: min(82vh, calc(100vh - 4rem)); overflow: auto;
      -webkit-overflow-scrolling: touch;
    }
    .sheet-head {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem;
      margin-bottom: 0.35rem;
    }
    .sheet-head > div { flex: 1; min-width: 0; }
    .sheet-close {
      width: 36px; height: 36px; border: 0; border-radius: 50%; flex: none;
      background: var(--cm-canvas); color: var(--cm-ink);
      display: grid; place-items: center; font-size: 1.35rem;
    }
    .sheet h3 { margin: 0; font-size: 1.25rem; font-weight: 800; color: var(--cm-ink); letter-spacing: -0.025em; }
    .sheet-head p { margin: 0.25rem 0 0; color: var(--cm-label); font-size: 0.81rem; font-weight: 500; }
    .sheet-empty {
      margin: 0.5rem 0 1rem; padding: 0.5rem 0.15rem;
      color: var(--cm-label); font-size: 0.85rem; font-weight: 500; line-height: 1.35;
    }
    .sheet-row {
      width: 100%; display: flex; align-items: center; gap: 0.55rem;
      padding: 0.35rem 0.75rem 0.35rem 0.35rem; border-radius: 16px; margin-bottom: 0.35rem; min-height: 44px;
    }
    .sheet-pick {
      flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.8rem;
      border: 0; background: transparent; padding: 0.4rem; text-align: left; color: inherit;
    }
    .sheet-row.on { background: var(--cm-canvas); }
    .si {
      width: 42px; height: 42px; border-radius: 14px; background: var(--cm-canvas);
      display: grid; place-items: center; color: var(--cm-ink); font-size: 1.3rem; flex: none;
    }
    .st { flex: 1; min-width: 0; }
    .st strong, .sr strong { display: block; font-size: 0.9rem; color: var(--cm-ink); font-weight: 700; }
    .st small, .sr small { display: block; margin-top: 0.15rem; font-size: 0.72rem; color: var(--cm-label); font-weight: 500; }
    .sr { text-align: right; }
    .sr small.ok { color: var(--cm-mint); font-weight: 700; }
    .defaut, .defaut-tag {
      flex: none; border: 0; border-radius: 999px; padding: 0.28rem 0.6rem;
      font-size: 0.68rem; font-weight: 700;
    }
    .defaut { background: var(--cm-ink); color: var(--cm-canvas); }
    .defaut-tag { background: color-mix(in srgb, var(--cm-mint) 16%, transparent); }
    .check { font-size: 1.25rem; color: var(--cm-dim); flex: none; }
    .check.on { color: var(--cm-blue); }
    .add-acct {
      width: 100%; display: flex; align-items: center; gap: 0.65rem; margin-top: 0.5rem;
      padding: 0.75rem; min-height: 44px; border-radius: 16px; border: 1.5px dashed #d3dfe7;
      background: transparent; color: var(--cm-link); font-size: 0.88rem; font-weight: 700;
    }
    .add-acct ion-icon { font-size: 1.3rem; }
    .quick-sheet { max-height: 82vh; }
    .qe-label {
      margin: 1rem 0 0.45rem; font-size: 0.72rem; font-weight: 800;
      letter-spacing: 0.06em; text-transform: uppercase; color: var(--cm-label);
    }
    .qe-row {
      width: 100%; display: flex; align-items: center; gap: 0.7rem;
      padding: 0.65rem 0.55rem; border-radius: 14px; margin-bottom: 0.25rem;
    }
    .qe-row.pick { border: 0; background: transparent; text-align: left; color: inherit; }
    .qe-row.pick:disabled { opacity: 0.45; }
    .qe-row .si[data-tone='primary'] { background: var(--cm-blue); color: var(--cm-on-blue); }
    .qe-row .si[data-tone='ink'] { background: var(--cm-ink); color: #fff; }
    .qe-ops { display: flex; gap: 0.2rem; flex: none; }
    .qe-btn {
      width: 34px; height: 34px; border: 0; border-radius: 10px; background: var(--cm-canvas);
      color: var(--cm-ink); display: grid; place-items: center; font-size: 1rem;
    }
    .qe-btn:disabled { opacity: 0.35; }
    .qe-btn.danger { color: #c0392b; }
    .qe-add { font-size: 1.35rem; color: var(--cm-link); flex: none; }
    .qe-empty { margin: 0.35rem 0 0; font-size: 0.8rem; color: var(--cm-label); }
  `
})
export class HomePage implements OnInit {
  readonly quick = inject(QuickActionsService);
  private readonly plugins = inject(PluginManagerService);
  private readonly capabilities = inject(CapabilityRegistryService);
  private readonly launcher = inject(PluginLauncherService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly api = inject(Payment2ApiClient);

  /**
   * Actions de la liste des comptes, déclarées par les plugins chargés. Aucun
   * plugin ne les demande ⇒ aucune ligne, plutôt qu'un bouton sans effet.
   */
  readonly accountActions = computed(() => this.capabilities.accountActions());

  readonly accounts = this.clientAccounts.accounts;
  readonly accountsLoading = this.clientAccounts.loading;
  readonly accountsError = this.clientAccounts.error;
  /** Compte affiché dans le bandeau : le compte actif, partagé avec les autres écrans. */
  readonly current = this.clientAccounts.active;
  readonly displayName = computed(
    () => this.clientAccounts.partyDisplayName() || this.auth.enrolled()?.displayName || ''
  );
  readonly initials = computed(() =>
    this.displayName()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
  );
  readonly recent = signal<RecentActivityItem[]>([]);
  readonly recentLoading = signal(true);
  readonly recentError = signal<string | null>(null);
  readonly defautErreur = signal<string | null>(null);
  readonly masked = signal(true);
  readonly acctIndex = this.clientAccounts.activeIndex;
  readonly sheetOpen = signal(false);
  readonly quickEditOpen = signal(false);
  readonly minQuick = QUICK_MIN;
  readonly maxQuick = QUICK_MAX;

  /** Grille d’accueil — uniquement le registry plugins (plus de shellExtras). */
  readonly homeServices = computed(() => this.plugins.shellServices());
  /** Widgets plugins (ex. bandeau pub) — montés via NgComponentOutlet. */
  readonly homeWidgets = computed(() => this.plugins.homeWidgets());

  readonly availableQuick = computed(() =>
    this.quick.catalog().filter((a) => !this.quick.isSelected(a.id))
  );

  readonly quickCountLabel = computed(() => {
    const n = this.quick.actions().length;
    const noun = this.i18n.t(n > 1 ? 'actions' : 'action');
    return `${n} ${noun} (${this.i18n.t('min')} ${QUICK_MIN})`;
  });

  ngOnInit(): void {
    void this.clientAccounts.reload();
    this.loadRecent();
  }

  ionViewWillEnter(): void {
    void this.clientAccounts.load();
  }

  /** Le compte choisi ici vaut pour toute l'app, pas seulement pour ce bandeau. */
  selectAccount(index: number): void {
    this.clientAccounts.selectByIndex(index);
  }

  /** Enregistre le compte par défaut. Le choix de séance, lui, reste sur la ligne. */
  async definirDefaut(account: { id: string }, event: Event): Promise<void> {
    event.stopPropagation();
    event.preventDefault();
    this.defautErreur.set(null);
    try {
      await this.clientAccounts.definirDefaut(account.id);
    } catch {
      this.defautErreur.set('Le compte par défaut n’a pas pu être enregistré.');
    }
  }

  /**
   * Le shell ne connaît pas la route : le lanceur ouvre le produit déclaré
   * par l'action (ex. `LINK` → plugin account-link).
   */
  async runAccountAction(action: CapabilityAccountAction): Promise<void> {
    this.closeSheets();
    await this.launcher.openByProduct(action.productCode);
  }

  private loadRecent(): void {
    this.recentLoading.set(true);
    this.recentError.set(null);
    const username = this.auth.enrolled()?.username?.trim();
    if (!username) {
      this.recentLoading.set(false);
      this.recent.set([]);
      this.recentError.set(null);
      return;
    }
    this.api.listTransactions({ page: 0, size: 5, initiatedBy: username }).subscribe({
      next: (page) => {
        this.recentLoading.set(false);
        this.recent.set(
          (page.items ?? []).map((tx) => {
            const mapped = mapGatewayTx(tx, (product) => this.capabilities.resolve(product));
            return {
              id: mapped.id,
              title: mapped.title,
              sub: mapped.sub,
              amount: mapped.amount,
              icon: mapped.icon,
              inflow: mapped.inflow
            };
          })
        );
      },
      error: (err: { error?: { message?: string }; message?: string }) => {
        this.recentLoading.set(false);
        this.recent.set([]);
        this.recentError.set(
          err?.error?.message || err?.message || 'Impossible de charger l’activité récente'
        );
      }
    });
  }

  closeSheets(): void {
    this.sheetOpen.set(false);
    this.quickEditOpen.set(false);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  formatAmount(n: number): string {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }
}
