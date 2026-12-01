import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PROVIDER_ICONS, PROVIDER_LABELS, type InboundTransfer } from '../../data';
import { DiasporaService } from '../../diaspora.service';

/** Accueil diaspora — mode d’emploi et envois en attente. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './diaspora.page.html',
  styleUrls: ['./diaspora.page.scss']
})
export class DiasporaPage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(DiasporaService);

  readonly pendingLabel = computed(() => {
    const n = this.store.pendingCount();
    return this.i18n.t(n > 1 ? 'diaspora.pendingCount' : 'diaspora.pendingCountOne', {
      count: n
    });
  });

  readonly steps = [
    { icon: 'send-outline', key: 'diaspora.step1' },
    { icon: 'notifications-outline', key: 'diaspora.step2' },
    { icon: 'wallet-outline', key: 'diaspora.step3' }
  ];

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  providerLabel(t: InboundTransfer): string {
    return PROVIDER_LABELS[t.provider];
  }

  providerIcon(t: InboundTransfer): string {
    return PROVIDER_ICONS[t.provider];
  }

  statusLabel(status: InboundTransfer['status']): string {
    return this.i18n.t(`diaspora.status.${status}`);
  }
}
