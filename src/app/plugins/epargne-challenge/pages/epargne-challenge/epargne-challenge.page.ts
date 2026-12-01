import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ChallengesService } from '../../challenges.service';

/** Liste des défis épargne. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './epargne-challenge.page.html',
  styleUrls: ['./epargne-challenge.page.scss']
})
export class EpargneChallengePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(ChallengesService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'challenge.count' : 'challenge.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  daysLabel(c: { daysLeft: number; status: string }): string {
    if (c.status === 'DONE') return this.i18n.t('Terminé');
    if (c.daysLeft <= 0) return this.i18n.t('challenge.expired');
    return this.i18n.t(
      c.daysLeft > 1 ? 'challenge.daysLeft' : 'challenge.daysLeftOne',
      { count: c.daysLeft }
    );
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/epargne-challenge-detail'], { queryParams: { id } });
  }
}
