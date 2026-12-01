import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import {
  DUE_AMOUNTS,
  PERIOD_LABELS,
  type AssociationPeriod
} from '../../data';
import { CotisationsService } from '../../cotisations.service';

/** Création d’une association avec cotisation. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './cotisations-create.page.html',
  styleUrls: ['./cotisations-create.page.scss']
})
export class CotisationsCreatePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly store = inject(CotisationsService);

  readonly amounts = DUE_AMOUNTS;
  readonly periods = Object.keys(PERIOD_LABELS) as AssociationPeriod[];

  readonly name = signal('');
  readonly dueAmount = signal(5_000);
  readonly period = signal<AssociationPeriod>('mensuelle');

  readonly canSubmit = computed(() => this.name().trim().length >= 2);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  periodLabel(p: AssociationPeriod): string {
    return PERIOD_LABELS[p];
  }

  submit(): void {
    if (!this.canSubmit()) return;
    const a = this.store.create({
      name: this.name(),
      dueAmount: this.dueAmount(),
      period: this.period()
    });
    const state: ConfirmState = {
      title: 'Association créée',
      amount: a.dueAmount,
      body: this.i18n.t('cotisations.createBody', {
        name: a.name,
        amount: formatFcfa(a.dueAmount),
        period: PERIOD_LABELS[a.period]
      }),
      ref: a.id.toUpperCase(),
      fee: 0,
      rows: [
        { k: 'Nom de l’association', v: a.name },
        { k: 'Cotisation', v: formatFcfa(a.dueAmount) },
        { k: 'Période', v: PERIOD_LABELS[a.period] }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
