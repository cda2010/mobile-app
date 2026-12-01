import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { WithdrawalCode } from '../../data';
import { RetraitCodeService } from '../../retrait-code.service';

/** Liste des codes actifs — affichage grand format et compte à rebours. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './retrait-code-active.page.html',
  styleUrls: ['./retrait-code-active.page.scss']
})
export class RetraitCodeActivePage implements OnDestroy {
  private readonly i18n = inject(I18nService);
  readonly store = inject(RetraitCodeService);

  private readonly now = signal(Date.now());
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'retrait.count' : 'retrait.countOne', { count: n });
  });

  readonly codes = computed(() => {
    this.now();
    return this.store.refreshExpired(this.store.codes());
  });

  constructor() {
    this.timer = setInterval(() => this.now.set(Date.now()), 1000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  countdownLabel(code: WithdrawalCode): string {
    const ms = this.store.remainingMs(code, this.now());
    if (code.status !== 'ACTIVE' || ms <= 0) {
      return this.i18n.t('retrait.expired');
    }
    const totalSec = Math.ceil(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    const time = `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    return this.i18n.t('retrait.remaining', { time });
  }

  isActive(code: WithdrawalCode): boolean {
    return code.status === 'ACTIVE' && this.store.remainingMs(code, this.now()) > 0;
  }
}
