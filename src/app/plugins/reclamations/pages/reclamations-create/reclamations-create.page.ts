import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ReclamationsService } from '../../reclamations.service';

/** Création d’une réclamation. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './reclamations-create.page.html',
  styleUrls: ['./reclamations-create.page.scss']
})
export class ReclamationsCreatePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  private readonly store = inject(ReclamationsService);

  readonly subject = signal('');
  readonly body = signal('');

  readonly canSubmit = computed(
    () => this.subject().trim().length >= 3 && this.body().trim().length >= 10
  );

  async submit(): Promise<void> {
    if (!this.canSubmit()) return;
    const ticket = this.store.create(this.subject(), this.body());
    const t = await this.toast.create({
      message: this.i18n.t('rec.createOk', { subject: ticket.subject }),
      duration: 2600,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/reclamations-detail'], {
      queryParams: { id: ticket.id },
      replaceUrl: true
    });
  }
}
