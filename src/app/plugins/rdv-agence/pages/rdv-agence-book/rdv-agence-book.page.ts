import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { MOTIFS } from '../../data';
import { RdvAgenceService } from '../../rdv-agence.service';

/** Réservation d’un rendez-vous en agence. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './rdv-agence-book.page.html',
  styleUrls: ['./rdv-agence-book.page.scss']
})
export class RdvAgenceBookPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(RdvAgenceService);

  readonly motifs = MOTIFS;
  readonly branchId = signal(this.store.branches[0]?.id ?? '');
  readonly date = signal('');
  readonly time = signal('10:00');
  readonly motif = signal<string>(MOTIFS[0]);

  readonly canSubmit = computed(
    () => !!this.branchId().trim() && !!this.date().trim() && !!this.time().trim()
  );

  async submit(): Promise<void> {
    if (!this.canSubmit()) return;
    const appt = this.store.book({
      branchId: this.branchId(),
      date: this.date(),
      time: this.time(),
      motif: this.motif()
    });
    if (!appt) return;
    const t = await this.toast.create({
      message: this.i18n.t('rdv.bookOk', { date: appt.date, time: appt.time }),
      duration: 2600,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/rdv-agence'], { replaceUrl: true });
  }
}
