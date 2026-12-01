import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { MarketplaceService } from '../../marketplace.service';

/** Historique des achats marketplace. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './marketplace-orders.page.html',
  styleUrls: ['./marketplace-orders.page.scss']
})
export class MarketplaceOrdersPage {
  readonly store = inject(MarketplaceService);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }
}
