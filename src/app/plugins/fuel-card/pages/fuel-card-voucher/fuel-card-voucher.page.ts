import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { VOUCHER_AMOUNTS } from '../../data';
import { FuelCardsService } from '../../fuel-cards.service';

/** Création et partage d’un voucher carburant. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './fuel-card-voucher.page.html',
  styleUrls: ['./fuel-card-voucher.page.scss']
})
export class FuelCardVoucherPage {
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(FuelCardsService);

  readonly amounts = VOUCHER_AMOUNTS;
  readonly amount = signal<number>(VOUCHER_AMOUNTS[1]);
  readonly code = signal<string | null>(null);
  readonly error = signal('');

  readonly canCreate = computed(() => {
    const card = this.store.selected();
    return !!card && card.balance >= this.amount() && !this.code();
  });

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  create(): void {
    this.error.set('');
    const card = this.store.selected();
    const amt = this.amount();
    if (!card) return;
    if (card.balance < amt) {
      this.error.set('Solde insuffisant');
      return;
    }
    if (!this.store.debit(card.id, amt)) {
      this.error.set('Solde insuffisant');
      return;
    }
    const code =
      'FUEL-' +
      Math.random().toString(36).slice(2, 6).toUpperCase() +
      '-' +
      Math.floor(1000 + Math.random() * 9000);
    this.code.set(code);
  }

  async copy(): Promise<void> {
    const c = this.code();
    if (!c) return;
    try {
      await navigator.clipboard.writeText(c);
      const t = await this.toast.create({
        message: this.i18n.t('Copié'),
        duration: 1600,
        position: 'bottom'
      });
      await t.present();
    } catch {
      /* ignore */
    }
  }

  async share(): Promise<void> {
    const c = this.code();
    if (!c) return;
    const text = this.i18n.t('fuel.voucherBody', {
      code: c,
      amount: formatFcfa(this.amount())
    });
    if (navigator.share) {
      try {
        await navigator.share({ title: this.i18n.t('Voucher créé'), text });
        return;
      } catch {
        /* user cancel or unsupported — fall through */
      }
    }
    await this.copy();
  }

  reset(): void {
    this.code.set(null);
    this.error.set('');
  }
}
