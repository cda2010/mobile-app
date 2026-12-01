import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ParrainageService } from '../../parrainage.service';

/** Formulaire d’invitation d’un proche. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './parrainage-invite.page.html',
  styleUrls: ['./parrainage-invite.page.scss']
})
export class ParrainageInvitePage {
  private readonly store = inject(ParrainageService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);

  readonly name = signal('');
  readonly phone = signal('');

  async save(): Promise<void> {
    if (!this.name().trim()) return;
    this.store.invite(this.name(), this.phone());
    const t = await this.toast.create({
      message: this.i18n.t('parrainage.inviteOk'),
      duration: 2000,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/parrainage'], { replaceUrl: true });
  }
}
