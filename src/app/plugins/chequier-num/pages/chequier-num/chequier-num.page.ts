import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { STATUS_ICONS, STATUS_LABELS, type DigitalChequeStatus } from '../../data';
import { ChequierNumService } from '../../chequier-num.service';

/** Liste des chèques numériques. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './chequier-num.page.html',
  styleUrls: ['./chequier-num.page.scss']
})
export class ChequierNumPage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(ChequierNumService);

  readonly countLabel = computed(() => {
    const n = this.store.cheques().length;
    return this.i18n.t(n > 1 ? 'chequier.count' : 'chequier.countOne', { count: n });
  });

  statusLabel(status: DigitalChequeStatus): string {
    return STATUS_LABELS[status];
  }

  statusIcon(status: DigitalChequeStatus): string {
    return STATUS_ICONS[status];
  }
}
