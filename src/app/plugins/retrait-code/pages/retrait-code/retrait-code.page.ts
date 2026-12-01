import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { CODE_TTL_MINUTES, WITHDRAWAL_AMOUNTS } from '../../data';
import { RetraitCodeService } from '../../retrait-code.service';

/** Création d’un code de retrait sans carte. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './retrait-code.page.html',
  styleUrls: ['./retrait-code.page.scss']
})
export class RetraitCodePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(RetraitCodeService);

  readonly amounts = WITHDRAWAL_AMOUNTS;
  readonly amount = signal(WITHDRAWAL_AMOUNTS[2]);
  readonly lastCode = signal<string | null>(null);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async generate(): Promise<void> {
    const entry = this.store.generate(this.amount());
    this.lastCode.set(entry.code);
    const t = await this.toast.create({
      message: this.i18n.t('retrait.generated', {
        code: entry.code,
        amount: formatFcfa(entry.amount),
        minutes: CODE_TTL_MINUTES
      }),
      duration: 3200,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/retrait-code-active']);
  }
}
