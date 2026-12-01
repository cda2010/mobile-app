import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import type { ConfirmState } from '../../../../shell/confirm/confirm.page';

const CLAIM_TYPES = [
  { id: 'sante', label: 'Soins de santé', icon: 'medkit-outline' },
  { id: 'voyage', label: 'Incident de voyage', icon: 'airplane-outline' },
  { id: 'autre', label: 'Autre', icon: 'help-circle-outline' }
] as const;

/** Déclaration de sinistre (mock). */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './insurance-claims.page.html',
  styleUrls: ['./insurance-claims.page.scss']
})
export class InsuranceClaimsPage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly types = CLAIM_TYPES;
  readonly selected = signal(0);

  submit(): void {
    const claim = this.types[this.selected()];
    const state: ConfirmState = {
      title: 'Sinistre déclaré',
      body: this.i18n.t('insurance.claimBody', { type: this.i18n.t(claim.label) }),
      ref: 'SN' + Math.floor(100000 + Math.random() * 899999)
    };
    void this.router.navigate(['/confirm'], { state });
  }
}
