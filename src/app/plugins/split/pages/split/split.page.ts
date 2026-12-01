import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { SplitBill } from '../../data';
import { SplitService } from '../../split.service';

/** Liste des partages de frais. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './split.page.html',
  styleUrls: ['./split.page.scss']
})
export class SplitPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(SplitService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'split.count' : 'split.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  statusLabel(s: SplitBill): string {
    return this.store.statusLabel(s.status);
  }

  progressLabel(s: SplitBill): string {
    return this.i18n.t('split.progress', {
      paid: this.store.paidCount(s),
      total: s.participants.length,
      pct: this.store.progress(s)
    });
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/split-detail'], { queryParams: { id } });
  }
}
