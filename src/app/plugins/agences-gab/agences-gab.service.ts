import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../core/api/payment2-api.client';
import { I18nService } from '../../core/i18n/i18n.service';
import {
  INITIAL_LOCATIONS,
  TYPE_LABELS,
  type Location,
  type LocationType
} from './data';

export type LocationFilter = 'ALL' | LocationType;

const COLLECTION = 'agences-gab';

/** Agences & GAB — CMS payment-content + fallback local. */
@Injectable({ providedIn: 'root' })
export class AgencesGabService {
  private readonly api = inject(Payment2ApiClient);
  private readonly i18n = inject(I18nService);

  private readonly locationsSignal = signal<Location[]>(
    INITIAL_LOCATIONS.map((l) => ({ ...l }))
  );
  private readonly filterSignal = signal<LocationFilter>('ALL');
  private readonly cityQuerySignal = signal('');
  private readonly selectedId = signal<string | null>(INITIAL_LOCATIONS[0]?.id ?? null);
  private readonly remoteOk = signal(false);
  private loading = false;

  readonly locations = this.locationsSignal.asReadonly();
  readonly filter = this.filterSignal.asReadonly();
  readonly cityQuery = this.cityQuerySignal.asReadonly();
  readonly fromCms = this.remoteOk.asReadonly();

  readonly selected = computed(() => {
    const list = this.locationsSignal();
    const id = this.selectedId();
    return list.find((l) => l.id === id) ?? null;
  });

  readonly filtered = computed(() => {
    const type = this.filterSignal();
    const query = this.cityQuerySignal().trim().toLowerCase();
    return this.locationsSignal().filter((l) => {
      if (type !== 'ALL' && l.type !== type) return false;
      if (!query) return true;
      return (
        l.city.toLowerCase().includes(query) ||
        l.name.toLowerCase().includes(query) ||
        l.address.toLowerCase().includes(query)
      );
    });
  });

  readonly count = computed(() => this.filtered().length);

  /** Charge la rubrique CMS ; en échec garde le seed local. */
  async refresh(): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    try {
      const docs = await firstValueFrom(
        this.api.getCollectionDocuments(COLLECTION, this.i18n.locale(), {
          channel: 'MOBILE',
          audience: 'RETAIL'
        })
      );
      const mapped = docs.map((d) => this.mapDoc(d)).filter((l): l is Location => !!l);
      if (mapped.length) {
        this.locationsSignal.set(mapped);
        this.remoteOk.set(true);
        const still = mapped.find((l) => l.id === this.selectedId());
        if (!still) {
          this.selectedId.set(mapped[0]?.id ?? null);
        }
      }
    } catch {
      this.remoteOk.set(false);
      this.locationsSignal.set(INITIAL_LOCATIONS.map((l) => ({ ...l })));
    } finally {
      this.loading = false;
    }
  }

  setFilter(value: LocationFilter): void {
    this.filterSignal.set(value);
  }

  setCityQuery(value: string): void {
    this.cityQuerySignal.set(value);
  }

  select(id: string): void {
    if (this.locationsSignal().some((l) => l.id === id)) {
      this.selectedId.set(id);
    }
  }

  typeLabel(type: LocationType): string {
    return TYPE_LABELS[type];
  }

  private mapDoc(doc: {
    code: string;
    title: string;
    attrs?: Record<string, unknown>;
  }): Location | null {
    const a = doc.attrs ?? {};
    const typeRaw = String(a['type'] ?? 'BRANCH').toUpperCase();
    const type: LocationType = typeRaw === 'ATM' ? 'ATM' : 'BRANCH';
    const services = Array.isArray(a['services'])
      ? a['services'].map((s) => String(s))
      : [];
    return {
      id: doc.code,
      name: doc.title,
      type,
      address: String(a['address'] ?? ''),
      city: String(a['city'] ?? ''),
      lat: typeof a['lat'] === 'number' ? a['lat'] : undefined,
      lng: typeof a['lng'] === 'number' ? a['lng'] : undefined,
      openNow: !!a['openNow'],
      services
    };
  }
}
