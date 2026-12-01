import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { RelevesService } from '../../releves.service';

/** Liste des relevés bancaires par mois. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './releves.page.html',
  styleUrls: ['./releves.page.scss']
})
export class RelevesPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(RelevesService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'releves.count' : 'releves.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/releves-detail'], { queryParams: { id } });
  }
}
