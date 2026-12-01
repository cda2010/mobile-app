import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';

/** Documents assurance. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './insurance-documents.page.html',
  styleUrls: ['./insurance-documents.page.scss']
})
export class InsuranceDocumentsPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  readonly docs = [
    { icon: 'document-text-outline', label: 'Attestation Santé famille', sub: 'Valable jusqu’au 30/09/2026' },
    { icon: 'reader-outline', label: 'Conditions générales', sub: 'CGV micro-assurance Coris' }
  ];

  send(label: string): void {
    const state: ConfirmState = {
      title: 'Document envoyé',
      body: this.i18n.t('insurance.documentBody', { document: this.i18n.t(label) }),
      ref: 'DC' + Math.floor(100000 + Math.random() * 899999)
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
