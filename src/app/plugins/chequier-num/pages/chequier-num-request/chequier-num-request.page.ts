import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ChequierNumService } from '../../chequier-num.service';

/** Demande d’un nouveau carnet de chèques numériques. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './chequier-num-request.page.html',
  styleUrls: ['./chequier-num-request.page.scss']
})
export class ChequierNumRequestPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(ChequierNumService);

  async submit(): Promise<void> {
    this.store.requestNewBook();
    const t = await this.toast.create({
      message: this.i18n.t('chequier.requestOk'),
      duration: 2600,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/chequier-num'], { replaceUrl: true });
  }
}
