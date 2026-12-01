import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import {
  PharmaciesGardeService,
  type PharmacyFilter
} from '../../pharmacies-garde.service';

/** Liste pharmacies de garde — filtre et recherche ville/quartier. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './pharmacies-garde.page.html',
  styleUrls: ['./pharmacies-garde.page.scss']
})
export class PharmaciesGardePage implements OnInit {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(PharmaciesGardeService);

  ngOnInit(): void {
    void this.store.refresh();
  }

  readonly filters: { id: PharmacyFilter; label: string }[] = [
    { id: 'ON_DUTY', label: 'De garde' },
    { id: 'ALL', label: 'Toutes' },
    { id: 'TONIGHT', label: 'Garde de nuit' },
    { id: 'WEEKEND', label: 'Garde week-end' }
  ];

  readonly queryInput = signal('');

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'pharmacies.count' : 'pharmacies.countOne', {
      count: n
    });
  });

  onFilter(id: PharmacyFilter): void {
    this.store.setFilter(id);
  }

  onQueryInput(value: string): void {
    this.queryInput.set(value);
    this.store.setQuery(value);
  }

  dutyLabel(duty: string): string {
    return this.store.dutyLabel(duty as 'TONIGHT' | 'WEEKEND' | 'DAY');
  }

  dutyStatus(onDuty: boolean): string {
    return this.i18n.t(onDuty ? 'pharmacies.onDuty' : 'pharmacies.closedDuty');
  }

  openUntil(time: string): string {
    return this.i18n.t('pharmacies.openUntil', { time });
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/pharmacies-garde-detail'], {
      queryParams: { id }
    });
  }
}
