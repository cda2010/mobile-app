import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import { CONTRIBUTION_AMOUNTS, FREQUENCIES, type TontineFrequency } from '../../data';
import { TontinesService } from '../../tontines.service';

/** Création d’une tontine. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './tontine-create.page.html',
  styleUrls: ['./tontine-create.page.scss']
})
export class TontineCreatePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly store = inject(TontinesService);

  readonly amounts = CONTRIBUTION_AMOUNTS;
  readonly frequencies = FREQUENCIES;
  readonly seatsOptions = [3, 4, 5, 6, 8, 10, 12];

  readonly name = signal('');
  readonly amount = signal<number>(CONTRIBUTION_AMOUNTS[2]);
  readonly frequency = signal<TontineFrequency>('Mensuelle');
  readonly seats = signal(6);

  readonly canSubmit = computed(() => this.name().trim().length >= 3);
  readonly pot = computed(() => this.amount() * this.seats());

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  submit(): void {
    if (!this.canSubmit()) return;
    const t = this.store.create({
      name: this.name(),
      contribution: this.amount(),
      frequency: this.frequency(),
      seats: this.seats()
    });
    const state: ConfirmState = {
      title: 'Tontine créée',
      amount: t.contribution,
      body: this.i18n.t('tontine.createBody', {
        name: t.name,
        code: t.inviteCode
      }),
      ref: t.inviteCode,
      fee: 0,
      rows: [
        { k: 'Cotisation', v: formatFcfa(t.contribution) },
        { k: 'Fréquence', v: t.frequency },
        { k: 'Nombre de membres', v: String(t.members.length) },
        { k: 'Code d’invitation', v: t.inviteCode }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
