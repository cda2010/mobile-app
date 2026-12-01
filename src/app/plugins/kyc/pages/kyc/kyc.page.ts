import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { STATUS_ICONS, STATUS_LABELS, type KycStatus } from '../../data';
import { KycService } from '../../kyc.service';

/** Statut du dossier KYC. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './kyc.page.html',
  styleUrls: ['./kyc.page.scss']
})
export class KycPage {
  readonly store = inject(KycService);

  readonly statusLabel = computed(() => {
    const s = this.store.status();
    return STATUS_LABELS[s];
  });

  statusIcon(s: KycStatus): string {
    return STATUS_ICONS[s];
  }

  formatDate(iso: string): string {
    try {
      return new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  }
}
