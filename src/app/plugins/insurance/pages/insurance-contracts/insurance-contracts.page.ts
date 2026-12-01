import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

/** Mes contrats assurance. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './insurance-contracts.page.html',
  styleUrls: ['./insurance-contracts.page.scss']
})
export class InsuranceContractsPage {}
