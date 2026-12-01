import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import { DURATION_DAYS, TARGET_AMOUNTS } from '../../data';
import { ChallengesService } from '../../challenges.service';

/** Création d’un défi épargne. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './epargne-challenge-create.page.html',
  styleUrls: ['./epargne-challenge-create.page.scss']
})
export class EpargneChallengeCreatePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly store = inject(ChallengesService);

  readonly targets = TARGET_AMOUNTS;
  readonly durations = DURATION_DAYS;

  readonly title = signal('');
  readonly targetAmount = signal(100_000);
  readonly daysTotal = signal(30);

  readonly canSubmit = computed(() => this.title().trim().length >= 2);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  submit(): void {
    if (!this.canSubmit()) return;
    const c = this.store.create({
      title: this.title(),
      targetAmount: this.targetAmount(),
      daysTotal: this.daysTotal()
    });
    const state: ConfirmState = {
      title: 'Défi créé',
      amount: c.targetAmount,
      body: this.i18n.t('challenge.createBody', {
        title: c.title,
        amount: formatFcfa(c.targetAmount),
        days: c.daysTotal
      }),
      ref: c.id.toUpperCase(),
      fee: 0,
      rows: [
        { k: 'Titre', v: c.title },
        { k: 'Objectif', v: formatFcfa(c.targetAmount) },
        { k: 'Durée', v: `${c.daysTotal} jours` }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
