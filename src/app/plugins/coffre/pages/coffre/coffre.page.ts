import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { GOAL_LABELS } from '../../data';
import { CoffresService } from '../../coffres.service';

/** Liste des coffres d’épargne. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './coffre.page.html',
  styleUrls: ['./coffre.page.scss']
})
export class CoffrePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(CoffresService);

  readonly countLabel = computed(() => {
    const n = this.store.count();
    return this.i18n.t(n > 1 ? 'coffre.count' : 'coffre.countOne', { count: n });
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  goalLabel(goal: keyof typeof GOAL_LABELS): string {
    return GOAL_LABELS[goal];
  }

  open(id: string): void {
    this.store.select(id);
    void this.router.navigate(['/coffre-detail']);
  }
}
