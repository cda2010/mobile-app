import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';
import { AMOUNT_PRESETS } from '../../data';
import { PlacementsService } from '../../placements.service';

/** Souscription à un fond OPCVM. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './placements-subscribe.page.html',
  styleUrls: ['./placements-subscribe.page.scss']
})
export class PlacementsSubscribePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly store = inject(PlacementsService);

  readonly amounts = AMOUNT_PRESETS;
  readonly amount = signal(100_000);

  readonly fund = computed(() => this.store.selected());
  readonly canSubmit = computed(() => {
    const f = this.fund();
    return f ? this.amount() >= f.minAmount : false;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) {
      this.store.select(id);
      const f = this.store.fundById(id);
      if (f) this.amount.set(Math.max(f.minAmount, AMOUNT_PRESETS[2]));
    }
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  submit(): void {
    const f = this.fund();
    if (!f || !this.canSubmit()) return;
    const sub = this.store.subscribe(f.id, this.amount());
    if (!sub) return;
    const state: ConfirmState = {
      title: 'Souscription OPCVM',
      amount: sub.amount,
      body: this.i18n.t('placements.subscribeOk', {
        amount: formatFcfa(sub.amount),
        name: sub.fundName
      }),
      ref: sub.id.toUpperCase(),
      fee: 0,
      rows: [
        { k: 'Fonds', v: sub.fundName },
        { k: 'Montant', v: formatFcfa(sub.amount) }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
