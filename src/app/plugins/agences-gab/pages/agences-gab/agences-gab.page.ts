import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { TYPE_ICONS, type LocationType } from '../../data';
import { AgencesGabService, type LocationFilter } from '../../agences-gab.service';

/** Liste agences & GAB — filtre type et recherche par ville. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './agences-gab.page.html',
  styleUrls: ['./agences-gab.page.scss']
})
export class AgencesGabPage implements OnInit {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(AgencesGabService);

  ngOnInit(): void {
    void this.store.refresh();
  }

  readonly filters: { id: LocationFilter; label: string }[] = [
    { id: 'ALL', label: 'Tous' },
    { id: 'BRANCH', label: 'Agence' },
    { id: 'ATM', label: 'GAB' }
  ];

  readonly cityInput = signal('');

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'agences.count' : 'agences.countOne', { count: n });
  });

  onFilter(id: LocationFilter): void {
    this.store.setFilter(id);
  }

  onCityInput(value: string): void {
    this.cityInput.set(value);
    this.store.setCityQuery(value);
  }

  typeIcon(type: LocationType): string {
    return TYPE_ICONS[type];
  }

  typeLabel(type: LocationType): string {
    return this.store.typeLabel(type);
  }

  openStatus(openNow: boolean): string {
    return this.i18n.t(openNow ? 'agences.open' : 'agences.closed');
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/agences-gab-detail'], { queryParams: { id } });
  }
}
