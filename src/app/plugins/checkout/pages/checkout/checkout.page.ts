import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CheckoutService } from '../../checkout.service';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

/** Écran checkout tool — résumé + PIN. */
@Component({
  standalone: true,
  imports: [IonicModule, TranslatePipe],
  templateUrl: './checkout.page.html',
  styleUrls: ['./checkout.page.scss']
})
export class CheckoutPage {
  private readonly router = inject(Router);
  private readonly checkout = inject(CheckoutService);

  readonly keys = KEYS;
  readonly pin = signal('');
  readonly busy = signal(false);

  readonly session = this.checkout.session;
  readonly pinLen = computed(() => this.pin().length);
  readonly total = computed(() => {
    const s = this.session();
    if (!s) return 0;
    return s.amount + (s.fee ?? 0);
  });

  constructor() {
    if (!this.checkout.session()) {
      void this.router.navigateByUrl('/tabs/home');
    }
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  cancel(): void {
    this.checkout.cancel();
  }

  onPinKey(k: string): void {
    if (!k || this.busy()) return;
    if (k === '⌫') {
      this.pin.update((p) => p.slice(0, -1));
      return;
    }
    if (this.pin().length >= 4) return;
    const next = this.pin() + k;
    this.pin.set(next);
    if (next.length === 4) {
      void this.submit();
    }
  }

  onBiometric(): void {
    if (this.busy()) return;
    this.pin.set('••••');
    void this.submit();
  }

  private async submit(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.checkout.complete();
    } finally {
      this.busy.set(false);
      this.pin.set('');
    }
  }
}
