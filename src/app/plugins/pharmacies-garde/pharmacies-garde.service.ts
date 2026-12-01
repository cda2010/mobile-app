import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Payment2ApiClient } from '../../core/api/payment2-api.client';
import { I18nService } from '../../core/i18n/i18n.service';
import { DUTY_LABELS, type Pharmacy, type PharmacyDuty } from './data';

export type PharmacyFilter = 'ALL' | 'ON_DUTY' | PharmacyDuty;

const COLLECTION = 'pharmacies-garde';

/** Pharmacies de garde — rubrique CMS `pharmacies-garde`. */
@Injectable({ providedIn: 'root' })
export class PharmaciesGardeService {
  private readonly api = inject(Payment2ApiClient);
  private readonly i18n = inject(I18nService);

  private readonly pharmaciesSignal = signal<Pharmacy[]>([]);
  private readonly filterSignal = signal<PharmacyFilter>('ON_DUTY');
  private readonly querySignal = signal('');
  private readonly selectedId = signal<string | null>(null);
  private readonly remoteOk = signal(false);
  private inflight: Promise<void> | null = null;

  readonly pharmacies = this.pharmaciesSignal.asReadonly();
  readonly filter = this.filterSignal.asReadonly();
  readonly query = this.querySignal.asReadonly();
  readonly fromCms = this.remoteOk.asReadonly();

  readonly selected = computed(() => {
    const list = this.pharmaciesSignal();
    const id = this.selectedId();
    return list.find((p) => p.id === id) ?? null;
  });

  readonly filtered = computed(() => {
    const filter = this.filterSignal();
    const query = this.querySignal().trim().toLowerCase();
    return this.pharmaciesSignal().filter((p) => {
      if (filter === 'ON_DUTY' && !p.onDuty) return false;
      if (filter !== 'ALL' && filter !== 'ON_DUTY' && p.duty !== filter) return false;
      if (!query) return true;
      return (
        p.city.toLowerCase().includes(query) ||
        p.district.toLowerCase().includes(query) ||
        p.name.toLowerCase().includes(query) ||
        p.address.toLowerCase().includes(query)
      );
    });
  });

  readonly count = computed(() => this.filtered().length);

  /** Charge la rubrique CMS. Liste vide si l’API échoue ou ne renvoie rien. */
  refresh(): Promise<void> {
    if (this.inflight) return this.inflight;
    this.inflight = this.load().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  private async load(): Promise<void> {
    try {
      const docs = await firstValueFrom(
        this.api.getCollectionDocuments(COLLECTION, this.i18n.locale(), {
          channel: 'MOBILE',
          audience: 'RETAIL'
        })
      );
      const mapped = docs.map((d) => this.mapDoc(d)).filter((p): p is Pharmacy => !!p);
      this.pharmaciesSignal.set(mapped);
      this.remoteOk.set(true);
      const still = mapped.find((p) => p.id === this.selectedId());
      if (!still) {
        this.selectedId.set(mapped.find((p) => p.onDuty)?.id ?? mapped[0]?.id ?? null);
      }
    } catch {
      if (this.pharmaciesSignal().length === 0) {
        this.remoteOk.set(false);
        this.selectedId.set(null);
      }
    }
  }

  setFilter(value: PharmacyFilter): void {
    this.filterSignal.set(value);
  }

  setQuery(value: string): void {
    this.querySignal.set(value);
  }

  select(id: string): void {
    if (this.pharmaciesSignal().some((p) => p.id === id)) {
      this.selectedId.set(id);
    }
  }

  dutyLabel(duty: PharmacyDuty): string {
    return DUTY_LABELS[duty];
  }

  private mapDoc(doc: {
    code: string;
    title: string;
    attrs?: Record<string, unknown>;
  }): Pharmacy | null {
    const a = doc.attrs ?? {};
    const dutyRaw = String(a['duty'] ?? 'DAY').toUpperCase();
    const duty: PharmacyDuty =
      dutyRaw === 'TONIGHT' || dutyRaw === 'WEEKEND' || dutyRaw === 'DAY'
        ? dutyRaw
        : 'DAY';
    const services = Array.isArray(a['services'])
      ? a['services'].map((s) => String(s))
      : [];
    return {
      id: doc.code,
      name: doc.title,
      address: String(a['address'] ?? ''),
      city: String(a['city'] ?? ''),
      district: String(a['district'] ?? ''),
      phone: String(a['phone'] ?? ''),
      lat: typeof a['lat'] === 'number' ? a['lat'] : undefined,
      lng: typeof a['lng'] === 'number' ? a['lng'] : undefined,
      onDuty: !!a['onDuty'],
      duty,
      openUntil: String(a['openUntil'] ?? ''),
      services
    };
  }
}
