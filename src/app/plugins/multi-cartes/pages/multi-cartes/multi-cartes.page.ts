import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { STATUS_LABELS, TYPE_LABELS, type CardLine } from '../../data';
import { CardsService } from '../../cards.service';

/** Liste des cartes physiques et virtuelles. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './multi-cartes.page.html',
  styleUrls: ['./multi-cartes.page.scss']
})
export class MultiCartesPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(CardsService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'cards.count' : 'cards.countOne', { count: n });
  });

  typeLabel(c: CardLine): string {
    return TYPE_LABELS[c.type];
  }

  statusLabel(c: CardLine): string {
    return STATUS_LABELS[c.status];
  }

  masked(c: CardLine): string {
    return `•••• ${c.last4}`;
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/multi-cartes-detail'], { queryParams: { id } });
  }
}
