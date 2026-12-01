import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ParrainageService } from '../../parrainage.service';

/** Saisie d’un code parrain reçu. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './parrainage-code.page.html',
  styleUrls: ['./parrainage-code.page.scss']
})
export class ParrainageCodePage {
  private readonly store = inject(ParrainageService);
  private readonly toast = inject(ToastController);

  readonly code = signal('');
  readonly applied = this.store.appliedCode;

  async apply(): Promise<void> {
    const result = this.store.applyCode(this.code());
    const t = await this.toast.create({
      message: result.message,
      duration: 2400,
      color: result.ok ? 'dark' : 'warning'
    });
    await t.present();
    if (result.ok) this.code.set('');
  }
}
