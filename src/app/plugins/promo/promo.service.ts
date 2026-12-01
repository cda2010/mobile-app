import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../core/api/payment2-api.client';
import { I18nService } from '../../core/i18n/i18n.service';
import { PluginManagerService } from '../../core/plugin/plugin-manager.service';
import { type HomePromo } from './promo.data';

/** Bandeau accueil — slot CMS `home.promo`. */
@Injectable({ providedIn: 'root' })
export class PromoService {
  private readonly api = inject(Payment2ApiClient);
  private readonly i18n = inject(I18nService);
  private readonly plugins = inject(PluginManagerService);

  private readonly remote = signal<HomePromo[]>([]);
  private readonly dismissed = signal(false);
  private inflight: Promise<void> | null = null;

  constructor() {
    this.clearPersistedDismiss();
  }

  readonly hidden = computed(() => this.dismissed());

  /** Promos CMS, masquées si le plugin cible n’est pas chargé. */
  readonly ranked = computed((): HomePromo[] => {
    const loaded = new Set(this.plugins.loadedIds());
    return this.remote().filter((p) => !p.pluginId || loaded.has(p.pluginId));
  });

  /** Charge le slot `home.promo`. Bandeau vide si l’API échoue ou ne renvoie rien. */
  refresh(): Promise<void> {
    if (this.inflight) return this.inflight;
    this.inflight = this.load().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  private async load(): Promise<void> {
    try {
      const cards = await firstValueFrom(
        this.api.getContent('home.promo', this.i18n.locale(), {
          channel: 'MOBILE',
          audience: 'RETAIL'
        })
      );
      this.remote.set(
        cards.map((c) => ({
          id: c.code || c.id,
          eyebrow: c.eyebrow ?? '',
          title: c.title,
          body: c.body ?? '',
          cta: c.cta ?? '',
          route: c.route ?? '/',
          icon: c.icon ?? 'megaphone-outline',
          tone: (c.tone as HomePromo['tone']) || 'blue',
          pluginId: c.pluginId,
          imageUrl: c.imageUrl,
          imageAlt: c.imageAlt
        }))
      );
    } catch {
      if (this.remote().length === 0) {
        this.remote.set([]);
      }
    }
  }

  dismissForWeek(): void {
    this.dismissed.set(true);
    this.track('dismiss', 'all');
  }

  showAgain(): void {
    this.dismissed.set(false);
    this.clearPersistedDismiss();
  }

  track(event: 'impression' | 'click' | 'dismiss', promoId: string): void {
    // eslint-disable-next-line no-console
    console.info('[promo]', event, promoId, new Date().toISOString());
  }

  private clearPersistedDismiss(): void {
    try {
      localStorage.removeItem('cm.promo.dismissedUntil');
      localStorage.removeItem('cm.promo.dismissedUntil.v2');
    } catch {
      /* ignore */
    }
  }
}
