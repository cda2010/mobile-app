import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { REQUEST_AMOUNTS } from '../../data';
import { DemandeArgentService } from '../../demande-argent.service';

/** Création d’une demande d’argent. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './demande-argent-create.page.html',
  styleUrls: ['./demande-argent-create.page.scss']
})
export class DemandeArgentCreatePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly store = inject(DemandeArgentService);

  readonly amounts = REQUEST_AMOUNTS;

  readonly label = signal('');
  readonly amount = signal(25_000);
  readonly note = signal('');

  readonly canSubmit = computed(() => this.label().trim().length >= 2);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  submit(): void {
    if (!this.canSubmit()) return;
    const r = this.store.create({
      label: this.label(),
      amount: this.amount(),
      note: this.note()
    });
    void this.router.navigate(['/demande-argent'], {
      state: {
        toast: this.i18n.t('demande.createBody', {
          label: r.label,
          amount: formatFcfa(r.amount)
        })
      }
    });
  }
}
