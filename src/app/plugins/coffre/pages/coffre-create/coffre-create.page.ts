import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import { DEPOSIT_AMOUNTS, GOAL_LABELS, type CoffreGoal } from '../../data';
import { CoffresService } from '../../coffres.service';

/** Création d’un coffre d’épargne. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './coffre-create.page.html',
  styleUrls: ['./coffre-create.page.scss']
})
export class CoffreCreatePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly store = inject(CoffresService);

  readonly targets = DEPOSIT_AMOUNTS.map((a) => a * 10);
  readonly goals = Object.keys(GOAL_LABELS) as CoffreGoal[];

  readonly name = signal('');
  readonly target = signal(100_000);
  readonly goal = signal<CoffreGoal>('projet');

  readonly canSubmit = computed(() => this.name().trim().length >= 3);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  goalLabel(g: CoffreGoal): string {
    return GOAL_LABELS[g];
  }

  submit(): void {
    if (!this.canSubmit()) return;
    const c = this.store.create({
      name: this.name(),
      target: this.target(),
      goal: this.goal()
    });
    const state: ConfirmState = {
      title: 'Coffre créé',
      amount: c.target,
      body: this.i18n.t('coffre.createBody', {
        name: c.name,
        amount: formatFcfa(c.target)
      }),
      ref: c.id.toUpperCase(),
      fee: 0,
      rows: [
        { k: 'Nom du coffre', v: c.name },
        { k: 'Objectif', v: GOAL_LABELS[c.goal] },
        { k: 'Montant cible', v: formatFcfa(c.target) }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
