import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { ClientAccountsService } from '../../../../core/accounts/client-accounts.service';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';

const COUNTS = [1, 2, 3, 5];
const AGENCIES = [
  { name: 'Agence Ouaga 2000', sub: 'Retrait au guichet · 5 jours' },
  { name: 'Agence Kwame N’Krumah', sub: 'Retrait au guichet · 5 jours' },
  { name: 'Livraison à domicile', sub: '+3 000 F · 7 jours' }
];

/** Chéquier — conversion Angular de app/ChequeScreen.tsx */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './cheque.page.html',
  styleUrls: ['./cheque.page.scss']
})
export class ChequePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly accounts = inject(ClientAccountsService);

  readonly counts = COUNTS;
  readonly agencies = AGENCIES;
  /** Un chéquier se rattache à un compte bancaire, pas au wallet. */
  readonly current = computed(() => this.accounts.firstOfKind('BANK'));
  readonly count = signal(1);
  readonly agency = signal(0);
  readonly masked = signal(false);

  readonly deliveryFee = computed(() => (this.agency() === 2 ? 3000 : 0));
  readonly totalFee = computed(() => this.count() * 2500 + this.deliveryFee());
  readonly rows = computed(() => {
    const n = this.count();
    const fee = this.deliveryFee();
    return [
      {
        k: 'Carnets demandés',
        v: this.i18n.t(n > 1 ? 'cheque.books' : 'cheque.book', { count: n })
      },
      { k: 'Chèques au total', v: this.i18n.t('cheque.cheques', { count: n * 25 }) },
      { k: 'Frais par carnet', v: '2 500 F' },
      { k: 'Livraison', v: fee ? formatFcfa(fee) : this.i18n.t('Gratuit') }
    ];
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  submit(): void {
    const n = this.count();
    const state: ConfirmState = {
      title: 'Demande enregistrée',
      body: this.i18n.t(n > 1 ? 'cheque.requestBody.many' : 'cheque.requestBody.one', {
        count: n
      }),
      ref: 'CM' + Math.floor(100000 + Math.random() * 899999)
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
