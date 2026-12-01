import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';

const PRODUCTS = [
  {
    id: 'sante',
    icon: 'medkit-outline',
    label: 'Santé famille',
    sub: 'Couverture soins · plafond 500 000 F/an',
    premium: 2500
  },
  {
    id: 'voyage',
    icon: 'airplane-outline',
    label: 'Voyage UEMOA',
    sub: 'Assistance 24 h/24 · 15 jours',
    premium: 1500
  },
  {
    id: 'scolaire',
    icon: 'school-outline',
    label: 'Scolaire',
    sub: 'Frais médicaux scolaires · 1 enfant',
    premium: 1000
  }
] as const;

/** Souscription — choix d’offre. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './insurance-subscribe.page.html',
  styleUrls: ['./insurance-subscribe.page.scss']
})
export class InsuranceSubscribePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  readonly products = PRODUCTS;
  readonly selected = signal(0);
  readonly current = computed(() => this.products[this.selected()] ?? this.products[0]);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  subscribe(): void {
    const p = this.current();
    const state: ConfirmState = {
      title: 'Souscription confirmée',
      amount: p.premium,
      body: this.i18n.t('insurance.subscribeBody', {
        plan: this.i18n.t(p.label),
        amount: formatFcfa(p.premium)
      }),
      ref: 'AS' + Math.floor(100000 + Math.random() * 899999),
      fee: 0,
      rows: [
        { k: 'Offre', v: p.label },
        { k: 'Fréquence', v: 'Mensuel' }
      ]
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
