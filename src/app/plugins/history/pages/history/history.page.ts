import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InfiniteScrollCustomEvent, IonicModule } from '@ionic/angular';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { Payment2ApiClient } from '../../../../core/api/payment2-api.client';
import { AuthService } from '../../../../core/auth/auth.service';
import { formatFcfa } from '../../../../core/coris-data/format';
import { mapGatewayTx } from '../../../../core/coris-data/gateway-tx.mapper';
import { CorisTx } from '../../../../core/coris-data/transactions';
import { ReplayDraftService } from '../../../../core/journey/replay-draft.service';
import { CapabilityRegistryService } from '../../../../core/plugin/capability-registry.service';
import { PluginLauncherService } from '../../../../core/plugin/plugin-launcher.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { P2ApprovalTrailComponent } from '../../../../shared/components/p2-approval-trail.component';
import { isWaitingApproval } from '../../../../shared/models/approval.models';

interface HistoryFilter {
  id: string;
  label: string;
  /** Params API — null = pas de filtre serveur. */
  product?: string;
  status?: string;
}

/** Filtres de statut : ils ne dépendent d'aucun produit. */
const STATUS_FILTERS: HistoryFilter[] = [
  { id: 'success', label: 'Validée', status: 'SUCCESS' },
  { id: 'pending', label: 'À valider', status: 'WAITING_APPROVAL' },
  { id: 'resumable', label: 'À terminer', status: 'AWAITING_USER_INPUT' },
  { id: 'failed', label: 'Échouée', status: 'FAILED' }
];

const PAGE_SIZE = 20;

interface HistoryGroup {
  day: string;
  items: CorisTx[];
}

/** Historique paginé — GET /gateway/transactions + filtres serveur. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, TranslatePipe, P2ApprovalTrailComponent],
  templateUrl: './history.page.html',
  styleUrls: ['./history.page.scss']
})
export class HistoryPage implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);
  private readonly replayDrafts = inject(ReplayDraftService);
  private readonly capabilities = inject(CapabilityRegistryService);
  private readonly launcher = inject(PluginLauncherService);

  /**
   * « Tout », puis un filtre par produit déclaré par les plugins chargés, puis
   * les statuts : désactiver un plugin retire sa puce sans toucher cette page.
   */
  readonly filters = computed<HistoryFilter[]>(() => [
    { id: 'all', label: 'Tout' },
    ...this.capabilities.historyFilters().map((f) => ({
      id: f.pluginId,
      label: f.label,
      product: f.productCode
    })),
    ...STATUS_FILTERS
  ]);

  readonly filterId = signal('all');
  readonly search = signal('');
  readonly selected = signal<CorisTx | null>(null);
  /** Feuille « Suivi de validation » — chargée à l'ouverture uniquement. */
  readonly approvalOf = signal<CorisTx | null>(null);
  readonly loading = signal(true);
  readonly loadingMore = signal(false);
  readonly error = signal<string | null>(null);
  readonly items = signal<CorisTx[]>([]);
  readonly page = signal(0);
  readonly hasMore = signal(false);
  readonly total = signal(0);

  private readonly search$ = new Subject<string>();
  private searchSub?: Subscription;
  private loadSub?: Subscription;

  readonly activeFilter = computed(() => {
    const filters = this.filters();
    return filters.find((f) => f.id === this.filterId()) ?? filters[0];
  });

  readonly inflowTotal = computed(() =>
    this.items()
      .filter((t) => t.inflow)
      .reduce((s, t) => s + Math.abs(t.rawAmount ?? 0), 0)
  );

  readonly outflowTotal = computed(() =>
    this.items()
      .filter((t) => !t.inflow)
      .reduce((s, t) => s + Math.abs(t.rawAmount ?? 0), 0)
  );

  readonly groups = computed((): HistoryGroup[] => {
    const byDay = new Map<string, CorisTx[]>();
    for (const tx of this.items()) {
      const day = dayLabel(tx.whenIso || tx.when);
      const list = byDay.get(day) ?? [];
      list.push(tx);
      byDay.set(day, list);
    }
    return [...byDay.entries()].map(([day, items]) => ({ day, items }));
  });

  readonly pageLabel = computed(() => {
    const loaded = this.items().length;
    const total = this.total();
    if (!total) return '';
    return `${loaded} / ${total}`;
  });

  ngOnInit(): void {
    this.searchSub = this.search$
      .pipe(debounceTime(350), distinctUntilChanged())
      .subscribe((q) => {
        this.search.set(q);
        this.reload();
      });
    this.reload();
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
    this.loadSub?.unsubscribe();
  }

  setFilter(id: string): void {
    if (this.filterId() === id) return;
    this.filterId.set(id);
    this.reload();
  }

  /** Icône discrète pour les critères de statut (produits = libellé seul). */
  filterIcon(id: string): string | null {
    switch (id) {
      case 'all':
        return 'apps-outline';
      case 'success':
        return 'checkmark-circle-outline';
      case 'pending':
        return 'time-outline';
      case 'resumable':
        return 'play-forward-outline';
      case 'failed':
        return 'close-circle-outline';
      default:
        return null;
    }
  }

  onSearchInput(ev: CustomEvent): void {
    const value = String((ev.detail as { value?: string | null })?.value ?? '').trim();
    this.search$.next(value);
  }

  reload(): void {
    this.loadSub?.unsubscribe();
    this.loading.set(true);
    this.loadingMore.set(false);
    this.error.set(null);
    this.page.set(0);
    this.items.set([]);
    this.hasMore.set(false);
    this.fetchPage(0, false);
  }

  async onInfinite(ev: InfiniteScrollCustomEvent): Promise<void> {
    if (!this.hasMore() || this.loading() || this.loadingMore()) {
      await ev.target.complete();
      return;
    }
    this.fetchPage(this.page() + 1, true, () => void ev.target.complete());
  }

  openDetail(tx: CorisTx): void {
    this.selected.set(tx);
  }

  closeDetail(): void {
    this.selected.set(null);
  }

  /** Vrai si la transaction est suspendue à un circuit d'approbation. */
  isPendingApproval(tx: CorisTx): boolean {
    return isWaitingApproval(tx.statusCode);
  }

  openApproval(tx: CorisTx): void {
    this.approvalOf.set(tx);
  }

  closeApproval(): void {
    this.approvalOf.set(null);
  }

  /** Vrai si le paiement attend encore une action du client (formulaire, code). */
  isResumable(tx: CorisTx): boolean {
    return !!tx.resumable;
  }

  /** Reprend l'opération là où payment-2 l'a laissée. */
  resume(tx: CorisTx): void {
    this.closeDetail();
    void this.router.navigate(['/resume', tx.ref]);
  }

  async replay(tx: CorisTx): Promise<void> {
    const target = tx.replay;
    if (!target) return;
    this.closeDetail();
    const productCode = (tx.productCode || tx.type || '').trim().toUpperCase();
    if (productCode && target.draft && Object.keys(target.draft).length) {
      this.replayDrafts.set({
        productCode,
        answers: target.draft,
        sourcePaymentId: tx.id
      });
    }
    // Le produit de la ligne prime : si le plugin a changé de route depuis,
    // le registre a raison ; sinon on rejoue la route figée dans la ligne.
    const opened = await this.launcher.openByProduct(productCode, {
      queryParams: target.queryParams
    });
    if (!opened) {
      await this.launcher.open(target.route, target.queryParams);
    }
  }

  formatStat(n: number): string {
    return formatFcfa(n);
  }

  private fetchPage(page: number, append: boolean, done?: () => void): void {
    const f = this.activeFilter();
    if (append) {
      this.loadingMore.set(true);
    } else {
      this.loading.set(true);
    }

    const username = this.auth.enrolled()?.username?.trim();
    this.loadSub = this.api
      .listTransactions({
        page,
        size: PAGE_SIZE,
        product: f.product,
        status: f.status,
        q: this.search() || undefined,
        initiatedBy: username || undefined
      })
      .subscribe({
        next: (res) => {
          const mapped = (res.items ?? []).map((tx) =>
            mapGatewayTx(tx, (product) => this.capabilities.resolve(product))
          );
          this.items.update((cur) => (append ? [...cur, ...mapped] : mapped));
          this.page.set(res.page ?? page);
          this.hasMore.set(!!res.hasMore);
          this.total.set(res.total ?? mapped.length);
          this.loading.set(false);
          this.loadingMore.set(false);
          this.error.set(null);
          done?.();
        },
        error: (err: { error?: { message?: string }; message?: string }) => {
          this.loading.set(false);
          this.loadingMore.set(false);
          if (!append) {
            this.error.set(err?.error?.message || err?.message || 'Impossible de charger l’historique');
            this.items.set([]);
          }
          done?.();
        }
      });
  }
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const today = new Date();
  const yday = new Date();
  yday.setDate(today.getDate() - 1);
  if (sameDay(d, today)) return "Aujourd'hui";
  if (sameDay(d, yday)) return 'Hier';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
