import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CreditPersoService } from '../../credit-perso.service';

/** Accueil crédit personnel — offres et raccourcis. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './credit-perso.page.html',
  styleUrls: ['./credit-perso.page.scss']
})
export class CreditPersoPage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(CreditPersoService);

  readonly pendingLabel = computed(() =>
    this.i18n.t('creditPerso.pending', { count: this.store.pendingCount() })
  );

  fcfa(n: number): string {
    return formatFcfa(n);
  }
}
